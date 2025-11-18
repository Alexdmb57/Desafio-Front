import { useState } from "react";

const API_BASE_URL = "http://localhost:8080";

function App() {
  // estado do login
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // estado da tela atual: "list" ou "form"
  const [screen, setScreen] = useState("list");

  // estado de clientes
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // estado do formulário de cliente
  const [form, setForm] = useState({
    nome: "",
    cpf: "",
    cep: "",
    logradouro: "",
    bairro: "",
    cidade: "",
    uf: "",
    complemento: "",
    telefones: [
      { id: crypto.randomUUID(), tipo: "CELULAR", numero: "" }
    ],
    emails: [
      { id: crypto.randomUUID(), enderecoEmail: "" }
    ]
  });

  function getAuthHeader(user, pass) {
    const token = btoa(`${user}:${pass}`);
    return `Basic ${token}`;
  }

  async function carregarClientes(user, pass) {
    try {
      setLoading(true);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await fetch(`${API_BASE_URL}/api/clientes`, {
        method: "GET",
        headers: {
          "Authorization": getAuthHeader(user, pass)
        }
      });

      if (response.status === 401 || response.status === 403) {
        throw new Error("Usuário ou senha inválidos, ou sem permissão.");
      }

      if (!response.ok) {
        throw new Error("Erro ao buscar clientes.");
      }

      const data = await response.json();
      setClientes(data);
      setIsLoggedIn(true);
      setIsAdmin(user === "admin"); // regra simples só pra estudo
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || "Erro ao comunicar com o servidor.");
      setIsLoggedIn(false);
      setClientes([]);
    } finally {
      setLoading(false);
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    if (!username || !password) {
      setErrorMessage("Informe usuário e senha.");
      return;
    }
    carregarClientes(username, password);
  }

  function handleLogout() {
    setIsLoggedIn(false);
    setIsAdmin(false);
    setClientes([]);
    setUsername("");
    setPassword("");
    setErrorMessage("");
    setSuccessMessage("");
    setScreen("list");
  }

  // --------- FORM HANDLERS BÁSICOS ---------

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  // --------- TELEFONES (com id fixo) ---------

  function handleTelefoneChange(id, field, value) {
    setForm(prev => ({
      ...prev,
      telefones: prev.telefones.map(t =>
        t.id === id ? { ...t, [field]: value } : t
      )
    }));
  }

  function handleAddTelefone() {
    setForm(prev => ({
      ...prev,
      telefones: [
        ...prev.telefones,
        { id: crypto.randomUUID(), tipo: "CELULAR", numero: "" }
      ]
    }));
  }

  function handleRemoveTelefone(id) {
    setForm(prev => {
      if (prev.telefones.length === 1) return prev; // garante pelo menos 1
      return {
        ...prev,
        telefones: prev.telefones.filter(t => t.id !== id)
      };
    });
  }

  // --------- E-MAILS (com id fixo) ---------

  function handleEmailChange(id, value) {
    setForm(prev => ({
      ...prev,
      emails: prev.emails.map(e =>
        e.id === id ? { ...e, enderecoEmail: value } : e
      )
    }));
  }

  function handleAddEmail() {
    setForm(prev => ({
      ...prev,
      emails: [
        ...prev.emails,
        { id: crypto.randomUUID(), enderecoEmail: "" }
      ]
    }));
  }

  function handleRemoveEmail(id) {
    setForm(prev => {
      if (prev.emails.length === 1) return prev; // garante pelo menos 1
      return {
        ...prev,
        emails: prev.emails.filter(e => e.id !== id)
      };
    });
  }

  // --------- SUBMIT DO FORMULÁRIO ---------

  async function handleSubmitCliente(e) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!form.nome.trim()) {
      setErrorMessage("Nome é obrigatório.");
      return;
    }
    if (!form.cpf.trim()) {
      setErrorMessage("CPF é obrigatório.");
      return;
    }

    const dto = {
      nome: form.nome,
      cpf: form.cpf,
      endereco: {
        cep: form.cep,
        logradouro: form.logradouro,
        bairro: form.bairro,
        cidade: form.cidade,
        uf: form.uf,
        complemento: form.complemento
      },
      telefones: form.telefones
        .filter(t => t.numero.trim() !== "")
        .map(t => ({
          tipo: t.tipo,
          numero: t.numero
        })),
      emails: form.emails
        .filter(e => e.enderecoEmail.trim() !== "")
        .map(e => ({
          enderecoEmail: e.enderecoEmail
        }))
    };

    if (dto.telefones.length === 0) {
      setErrorMessage("Pelo menos um telefone deve ser informado.");
      return;
    }
    if (dto.emails.length === 0) {
      setErrorMessage("Pelo menos um e-mail deve ser informado.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/api/clientes`, {
        method: "POST",
        headers: {
          "Authorization": getAuthHeader(username, password),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(dto)
      });

      if (response.status === 400) {
        const body = await response.json();
        if (body.erro) {
          setErrorMessage(body.erro);
        } else {
          setErrorMessage("Erro de validação: " + JSON.stringify(body));
        }
        return;
      }

      if (response.status === 403 || response.status === 401) {
        setErrorMessage("Você não tem permissão para cadastrar clientes.");
        return;
      }

      if (!response.ok) {
        setErrorMessage("Erro ao salvar cliente.");
        return;
      }

      setSuccessMessage("Cliente cadastrado com sucesso!");

      // reseta formulário com novos ids
      setForm({
        nome: "",
        cpf: "",
        cep: "",
        logradouro: "",
        bairro: "",
        cidade: "",
        uf: "",
        complemento: "",
        telefones: [{ id: crypto.randomUUID(), tipo: "CELULAR", numero: "" }],
        emails: [{ id: crypto.randomUUID(), enderecoEmail: "" }]
      });

      setScreen("list");
      await carregarClientes(username, password);
    } catch (err) {
      console.error(err);
      setErrorMessage("Erro ao comunicar com o servidor.");
    } finally {
      setLoading(false);
    }
  }

  // --------- RENDER ---------

  return (
    <div className="app">
      <h1>Desafio Backend - Frontend React</h1>
      <p className="subtitle">
        Autenticação Basic + CRUD de clientes consumindo a API em Spring Boot.
      </p>

      {/* LOGIN */}
      {!isLoggedIn && (
        <div className="card">
          <h2>Login</h2>
          <p>Use os usuários da API:</p>
          <ul>
            <li><b>admin</b> / <code>123qwe!@#</code> (admin)</li>
            <li><b>usuario</b> / <code>123qwe123</code> (leitura)</li>
          </ul>

          <form onSubmit={handleLogin} className="form">
            <label>
              Usuário:
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="admin ou usuario"
              />
            </label>

            <label>
              Senha:
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="senha"
              />
            </label>

            {errorMessage && (
              <div className="error">{errorMessage}</div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      )}

      {/* LISTA DE CLIENTES */}
      {isLoggedIn && screen === "list" && (
        <div className="card">
          <div className="header">
            <div>
              <h2>Clientes cadastrados</h2>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "#555" }}>
                Logado como: <b>{username}</b> ({isAdmin ? "ADMIN" : "USER"})
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              {isAdmin && (
                <button type="button" onClick={() => {
                  setErrorMessage("");
                  setSuccessMessage("");
                  setScreen("form");
                }}>
                  Novo cliente
                </button>
              )}
              <button type="button" onClick={handleLogout}>
                Sair
              </button>
            </div>
          </div>

          {loading && <p>Carregando clientes...</p>}

          {successMessage && (
            <div className="success" style={{ marginTop: "0.5rem" }}>
              {successMessage}
            </div>
          )}

          {!loading && clientes.length === 0 && (
            <p>Nenhum cliente encontrado.</p>
          )}

          {!loading && clientes.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome</th>
                  <th>CPF</th>
                  <th>Cidade/UF</th>
                  <th>E-mails</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map(cliente => (
                  <tr key={cliente.id}>
                    <td>{cliente.id}</td>
                    <td>{cliente.nome}</td>
                    <td>{cliente.cpf}</td>
                    <td>
                      {cliente.endereco
                        ? `${cliente.endereco.cidade} - ${cliente.endereco.uf}`
                        : "-"}
                    </td>
                    <td>
                      {cliente.emails && cliente.emails.length > 0
                        ? cliente.emails.map(e => e.enderecoEmail).join(", ")
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {errorMessage && (
            <div className="error" style={{ marginTop: "1rem" }}>
              {errorMessage}
            </div>
          )}
        </div>
      )}

      {/* FORMULÁRIO DE CLIENTE */}
      {isLoggedIn && screen === "form" && isAdmin && (
        <div className="card">
          <div className="header">
            <h2>Novo cliente</h2>
            <button
              type="button"
              onClick={() => {
                setErrorMessage("");
                setSuccessMessage("");
                setScreen("list");
              }}
            >
              Voltar
            </button>
          </div>

          <form className="form" onSubmit={handleSubmitCliente}>
            <label>
              Nome*:
              <input
                type="text"
                name="nome"
                value={form.nome}
                onChange={handleFormChange}
                placeholder="Nome completo"
              />
            </label>

            <label>
              CPF*:
              <input
                type="text"
                name="cpf"
                value={form.cpf}
                onChange={handleFormChange}
                placeholder="Somente números ou com máscara"
              />
            </label>

            <h3>Endereço</h3>

            <label>
              CEP:
              <input
                type="text"
                name="cep"
                value={form.cep}
                onChange={handleFormChange}
                placeholder="Somente números ou com máscara"
              />
            </label>

            <label>
              Logradouro:
              <input
                type="text"
                name="logradouro"
                value={form.logradouro}
                onChange={handleFormChange}
              />
            </label>

            <label>
              Bairro:
              <input
                type="text"
                name="bairro"
                value={form.bairro}
                onChange={handleFormChange}
              />
            </label>

            <label>
              Cidade:
              <input
                type="text"
                name="cidade"
                value={form.cidade}
                onChange={handleFormChange}
              />
            </label>

            <label>
              UF:
              <input
                type="text"
                name="uf"
                value={form.uf}
                onChange={handleFormChange}
                placeholder="Ex: DF"
              />
            </label>

            <label>
              Complemento:
              <input
                type="text"
                name="complemento"
                value={form.complemento}
                onChange={handleFormChange}
              />
            </label>

            <h3>Telefones*</h3>
            {form.telefones.map((tel) => (
              <div
                key={tel.id}
                style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}
              >
                <select
                  value={tel.tipo}
                  onChange={e => handleTelefoneChange(tel.id, "tipo", e.target.value)}
                >
                  <option value="CELULAR">Celular</option>
                  <option value="RESIDENCIAL">Residencial</option>
                  <option value="COMERCIAL">Comercial</option>
                </select>
                <input
                  type="text"
                  value={tel.numero}
                  onChange={e => handleTelefoneChange(tel.id, "numero", e.target.value)}
                  placeholder="Número"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveTelefone(tel.id)}
                >
                  Remover
                </button>
              </div>
            ))}
            <button type="button" onClick={handleAddTelefone}>
              + Adicionar telefone
            </button>

            <h3>E-mails*</h3>
            {form.emails.map((em) => (
              <div
                key={em.id}
                style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}
              >
                <input
                  type="email"
                  value={em.enderecoEmail}
                  onChange={e => handleEmailChange(em.id, e.target.value)}
                  placeholder="email@dominio.com"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveEmail(em.id)}
                >
                  Remover
                </button>
              </div>
            ))}
            <button type="button" onClick={handleAddEmail}>
              + Adicionar e-mail
            </button>

            {errorMessage && (
              <div className="error">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="success">
                {successMessage}
              </div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Salvando..." : "Salvar cliente"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
