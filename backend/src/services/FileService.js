
const fs = require("node:fs/promises");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");

const execFileAsync = promisify(execFile);

class FileService {
    constructor() {
        this.rootPath = null;
    }

    async selectFolder() {
        if (process.platform !== "win32") {
            throw new Error(
                "현재 폴더 선택 기능은 Windows에서만 사용할 수 있습니다."
            );
        }

        const script = `
$source = @'
using System;
using System.Runtime.InteropServices;

[ComImport]
[Guid("42F85136-DB7E-439C-85F1-E4075D135FC8")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFileDialog
{
    [PreserveSig] int Show(IntPtr parent);
    [PreserveSig] int SetFileTypes(uint count, IntPtr types);
    [PreserveSig] int SetFileTypeIndex(uint index);
    [PreserveSig] int GetFileTypeIndex(out uint index);
    [PreserveSig] int Advise(IntPtr events, out uint cookie);
    [PreserveSig] int Unadvise(uint cookie);
    [PreserveSig] int SetOptions(uint options);
    [PreserveSig] int GetOptions(out uint options);
    [PreserveSig] int SetDefaultFolder(IntPtr folder);
    [PreserveSig] int SetFolder(IntPtr folder);
    [PreserveSig] int GetFolder(out IntPtr folder);
    [PreserveSig] int GetCurrentSelection(out IntPtr item);
    [PreserveSig] int SetFileName([MarshalAs(UnmanagedType.LPWStr)] string name);
    [PreserveSig] int GetFileName(out IntPtr name);
    [PreserveSig] int SetTitle([MarshalAs(UnmanagedType.LPWStr)] string title);
    [PreserveSig] int SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
    [PreserveSig] int SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string label);
    [PreserveSig] int GetResult(out IShellItem item);
    [PreserveSig] int AddPlace(IntPtr item, uint alignment);
    [PreserveSig] int SetDefaultExtension([MarshalAs(UnmanagedType.LPWStr)] string extension);
    [PreserveSig] int Close(int result);
    [PreserveSig] int SetClientGuid(ref Guid guid);
    [PreserveSig] int ClearClientData();
    [PreserveSig] int SetFilter(IntPtr filter);
}

[ComImport]
[Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellItem
{
    [PreserveSig] int BindToHandler(IntPtr context, ref Guid handler, ref Guid iid, out IntPtr result);
    [PreserveSig] int GetParent(out IShellItem parent);
    [PreserveSig] int GetDisplayName(uint nameType, out IntPtr name);
    [PreserveSig] int GetAttributes(uint mask, out uint attributes);
    [PreserveSig] int Compare(IShellItem other, uint hint, out int order);
}

public static class FolderPicker
{
    public static string PickFolder()
    {
        Type dialogType = Type.GetTypeFromCLSID(
            new Guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7")
        );

        object instance = Activator.CreateInstance(dialogType);
        IFileDialog dialog = (IFileDialog)instance;

        try
        {
            uint options;
            Marshal.ThrowExceptionForHR(dialog.GetOptions(out options));

            // FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST
            options |= 0x20 | 0x40 | 0x800;

            Marshal.ThrowExceptionForHR(dialog.SetOptions(options));

            Marshal.ThrowExceptionForHR(
                dialog.SetTitle("TXT 파일이 있는 폴더를 선택하세요.")
            );

            int result = dialog.Show(IntPtr.Zero);

            // 사용자가 취소한 경우
            if (result == unchecked((int)0x800704C7))
            {
                return null;
            }

            Marshal.ThrowExceptionForHR(result);

            IShellItem selectedItem;
            Marshal.ThrowExceptionForHR(
                dialog.GetResult(out selectedItem)
            );

            try
            {
                IntPtr pathPointer;

                Marshal.ThrowExceptionForHR(
                    selectedItem.GetDisplayName(
                        0x80058000,
                        out pathPointer
                    )
                );

                try
                {
                    return Marshal.PtrToStringUni(pathPointer);
                }
                finally
                {
                    Marshal.FreeCoTaskMem(pathPointer);
                }
            }
            finally
            {
                Marshal.ReleaseComObject(selectedItem);
            }
        }
        finally
        {
            Marshal.ReleaseComObject(dialog);
        }
    }
}
'@

Add-Type -TypeDefinition $source -Language CSharp

$selectedPath = [FolderPicker]::PickFolder()

if ($selectedPath) {
    [Console]::Write($selectedPath)
}
`;

        const encodedScript = Buffer
            .from(script, "utf16le")
            .toString("base64");

        const { stdout } = await execFileAsync(
            "powershell.exe",
            [
                "-NoProfile",
                "-STA",
                "-EncodedCommand",
                encodedScript
            ],
            {
                windowsHide: true,
                encoding: "utf8",
                maxBuffer: 1024 * 1024
            }
        );

        const selectedPath = stdout.trim();

        if (!selectedPath) {
            return null;
        }

        const realPath = await fs.realpath(selectedPath);
        const stat = await fs.stat(realPath);

        if (!stat.isDirectory()) {
            throw new Error("선택한 경로가 폴더가 아닙니다.");
        }

        this.rootPath = realPath;

        return {
            rootPath: this.rootPath,
            ...(await this.listEntries(""))
        };
    }

    async resolvePath(relativePath = "") {
        if (!this.rootPath) {
            throw new Error("먼저 폴더를 선택해 주세요.");
        }

        const normalizedPath = String(relativePath)
            .replace(/\\/g, "/");

        if (path.isAbsolute(normalizedPath)) {
            throw new Error("허용되지 않은 경로입니다.");
        }

        const targetPath = path.resolve(
            this.rootPath,
            normalizedPath
        );

        const realPath = await fs.realpath(targetPath);
        const relativeToRoot = path.relative(
            this.rootPath,
            realPath
        );

        if (
            relativeToRoot === ".." ||
            relativeToRoot.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relativeToRoot)
        ) {
            throw new Error(
                "선택한 폴더 외부에는 접근할 수 없습니다."
            );
        }

        return realPath;
    }

    async listEntries(relativePath = "") {
        const directoryPath = await this.resolvePath(relativePath);
        const stat = await fs.stat(directoryPath);

        if (!stat.isDirectory()) {
            throw new Error("폴더가 아닙니다.");
        }

        const dirents = await fs.readdir(directoryPath, {
            withFileTypes: true
        });

        const entries = dirents
            .filter((entry) => {
                if (entry.isDirectory()) {
                    return true;
                }

                return (
                    entry.isFile() &&
                    path.extname(entry.name).toLowerCase() === ".txt"
                );
            })
            .map((entry) => {
                const entryPath = path.join(
                    directoryPath,
                    entry.name
                );

                const relativeEntryPath = path
                    .relative(this.rootPath, entryPath)
                    .split(path.sep)
                    .join("/");

                return {
                    name: entry.name,
                    type: entry.isDirectory() ? "folder" : "file",
                    relativePath: relativeEntryPath
                };
            })
            .sort((a, b) => {
                // 폴더를 먼저 표시하고 이름순으로 정렬
                if (a.type !== b.type) {
                    return a.type === "folder" ? -1 : 1;
                }

                return a.name.localeCompare(b.name, "ko");
            });

        return {
            currentPath: relativePath,
            entries
        };
    }

    async readText(relativePath) {
        if (path.extname(relativePath).toLowerCase() !== ".txt") {
            throw new Error("TXT 파일만 읽을 수 있습니다.");
        }

        const filePath = await this.resolvePath(relativePath);
        const stat = await fs.stat(filePath);

        if (!stat.isFile()) {
            throw new Error("파일이 아닙니다.");
        }

        const content = await fs.readFile(filePath, "utf8");

        return {
            name: path.basename(filePath),
            relativePath,
            content: content.replace(/^\uFEFF/, "")
        };
    }
}

module.exports = FileService;
