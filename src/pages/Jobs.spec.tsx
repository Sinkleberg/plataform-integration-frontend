import { render, screen, waitFor } from '@testing-library/react';
import { Jobs } from './Jobs';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-123',
  }),
}));

const mockJobs = [
  {
    id: 10,
    status: 'SUCCESS',
    error_message: null,
    event_id: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 11,
    status: 'FAILED',
    error_message: 'Salesforce API connection timeout',
    event_id: 2,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: mockJobs });
});

test('renderiza a lista de despachos com sucesso', async () => {
  render(<Jobs />);

  expect(screen.getByText('Fila de Despachos (Jobs)')).toBeInTheDocument();

  await waitFor(() => {
    expect(screen.getByText('#10')).toBeInTheDocument();
  });

  expect(screen.getByText('#11')).toBeInTheDocument();
  expect(screen.getByText('Salesforce API connection timeout')).toBeInTheDocument();
});
