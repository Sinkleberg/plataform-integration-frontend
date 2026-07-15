// Altere para a porta real do seu backend Rails (geralmente 3000)
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api/v1';

// Auxiliar para buscar os headers dinamicamente (com Token e Tenant)
const getHeaders = () => {
  const token = localStorage.getItem('auth_token');
  const tenantId = localStorage.getItem('tenant_id') || 'Global'; // Padrão do seu print
  
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    'X-Tenant-ID': tenantId
  };
};

export const apiService = {
  // 1. Testar saúde do Backend (Health Check)
  testConnection: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/up`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!response.ok) throw new Error(`Status: ${response.status}`);
      return await response.json();
    } catch (error) {
      throw new Error(`Falha na conexão: ${error.message}`);
    }
  },

  // 2. Autenticação (Login)
  login: async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    if (!response.ok) throw new Error('Credenciais inválidas');
    const data = await response.json();
    
    // Salva a sessão no navegador
    if (data.token) localStorage.setItem('auth_token', data.token);
    if (data.tenant_id) localStorage.setItem('tenant_id', data.tenant_id);
    
    return data;
  },

  // 3. Criar Usuário (Novo Operador)
  createUser: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ user: userData }) // Padrão de nesting do Rails
    });
    if (!response.ok) throw new Error('Erro ao criar usuário');
    return await response.json();
  },

  // 4. Criar Customer (Cliente/Empresa)
  createCustomer: async (customerData) => {
    const response = await fetch(`${API_BASE_URL}/customers`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ customer: customerData })
    });
    if (!response.ok) throw new Error('Erro ao criar cliente');
    return await response.json();
  }
};