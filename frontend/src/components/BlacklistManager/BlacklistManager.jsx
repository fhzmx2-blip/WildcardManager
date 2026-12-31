
import SimpleBlacklist from "./SimpleBlacklist";
import MutualBlacklist from "./MutualBlacklist";
import BoxBlacklist from "./BoxBlacklist";

function BlacklistManager({
                              simpleBlacklist,
                              onSimpleBlacklistChange,
                              mutualBlacklist,
                              onMutualBlacklistChange,
                              boxBlacklist,
                              onBoxBlacklistChange,
                              boxes
                          }) {
    return (
        <section className="blacklist-manager">
            <SimpleBlacklist
                blacklist={simpleBlacklist}
                onChange={onSimpleBlacklistChange}
            />

            <MutualBlacklist
                blacklist={mutualBlacklist}
                onChange={onMutualBlacklistChange}
            />

            <BoxBlacklist
                blacklist={boxBlacklist}
                boxes={boxes}
                onChange={onBoxBlacklistChange}
            />
        </section>
    );
}

export default BlacklistManager;
