const modules = [
  ["01", "Diagnóstico", "Inventário, análise de hardware e relatórios técnicos.", "Fundação"],
  ["02", "Manutenção", "Rotinas assistidas com confirmação e histórico.", "Planejado"],
  ["03", "Drivers", "Comparação de versões e backup seletivo aprovado.", "Planejado"],
  ["04", "Ordens de serviço", "Clientes, equipamentos, orçamento e andamento.", "Planejado"]
];
export default function App() {
  return <main className="shell">
    <header className="topbar"><a className="brand" href="#"><span className="mark">N</span><span>NETOINFO<small>TECNOLOGIA E MANUTENÇÃO</small></span></a><nav><a href="#modules">Módulos</a><a href="#reference">Site oficial</a><a href="#status">Status</a></nav><span className="env">AMBIENTE DE DESENVOLVIMENTO</span></header>
    <section className="hero"><p className="eyebrow">PLATAFORMA DE OPERAÇÃO TÉCNICA</p><h1>Controle técnico.<br/><em>Gestão inteligente.</em></h1><p className="lead">Uma plataforma integrada para diagnóstico, manutenção, reparos, estoque, ordens de serviço e anúncios da NetoInfo.</p><div className="actions"><a className="primary" href="#modules">Explorar módulos</a><a className="secondary" href="https://netoinfocampinas.com.br/" target="_blank" rel="noreferrer">Site NetoInfo ↗</a></div><div className="hero-foot"><span>01 / FUNDAÇÃO DO SISTEMA</span><span>WINDOWS · WEB · ANDROID · iOS</span></div></section>
    <section id="modules" className="section"><div className="section-head"><div><p className="eyebrow">CENTRAL DE OPERAÇÕES</p><h2>Módulos da plataforma</h2></div><span className="counter">04 COMPONENTES INICIAIS</span></div><div className="cards">{modules.map(([n,t,d,s])=><article className="module" key={n}><span className="module-no">{n}</span><h3>{t}</h3><p>{d}</p><small>{s}</small></article>)}</div></section>
    <section id="reference" className="site-strip"><div><p className="eyebrow">REFERÊNCIA COMERCIAL</p><h2>O ecossistema NetoInfo</h2><p>Manutenção preventiva, reparos, otimização e avaliação de hardware usado — organizados em uma única operação.</p></div><a href="https://netoinfocampinas.com.br/" target="_blank" rel="noreferrer">Acessar site oficial ↗</a></section>
    <footer id="status"><span>NETOINFO PLATFORM · V0.1.0</span><span>FUNDAÇÃO — NÃO UTILIZAR EM PRODUÇÃO</span></footer>
  </main>;
}
