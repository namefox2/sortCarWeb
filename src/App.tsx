const vehicleTypes = ['1톤', '2.5톤', '5톤', '11톤']

function App() {
  return (
    <div className="layout">
      <header className="header">
        <h1>🚚 차량 크기별 물류 분리</h1>
      </header>

      <main className="main">
        <section className="card">
          <h2>화물 입력</h2>
          <p className="placeholder">준비 중입니다.</p>
        </section>

        <section className="card">
          <h2>차종별 분류 결과</h2>
          <div className="grid">
            {vehicleTypes.map((v) => (
              <div key={v} className="bucket">
                <strong>{v}</strong>
                <span>0건</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="footer">sortCarWeb v0.0.1</footer>
    </div>
  )
}

export default App
