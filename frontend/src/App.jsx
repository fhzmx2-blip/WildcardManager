import { useState } from "react";

function App() {
  const [message, setMessage] = useState("백엔드 응답 대기 중...");

  const connectBackend = async () => {
    try {
      const response = await fetch("http://localhost:3000/");
      const data = await response.text();
      setMessage(data);
    } catch (error) {
      setMessage("백엔드 연결 실패: " + error.message);
    }
  };

  return (
      <div style={{ padding: "30px" }}>
        <h1>WildcardManager3.0</h1>
        <button onClick={connectBackend}>백엔드 연결 테스트</button>
        <p>{message}</p>
      </div>
  );
}

export default App;