import { render, screen, waitFor } from '@testing-library/react';
import { AuditLogs } from './AuditLogs';
import { expect, test, vi, beforeEach } from 'vitest';
import { api } from '@/api/api';

vi.mock('@/api/api', () => ({
  api: {
    get: vi.fn(),
  },
}));

vi.mock('@/store/authStore', () => ({
  useAuthStore: () => ({
    activeProjectId: 'project-123',
  }),
}));

const mockLogs = [
  {
    id: 1,
    action: 'USER_LOGIN',
    details: 'User John Doe logged in from 127.0.0.1',
    event_id: null,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    action: 'INTEGRATION_CREATED',
    details: 'Created connection to Salesforce',
    event_id: null,
    created_at: new Date().toISOString(),
  }
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: mockLogs });
});

test('renderiza os logs de auditoria com sucesso', async () => {
  render(<AuditLogs />);

  expect(screen.getByText('Logs de Auditoria')).toBeInTheDocument();

  await waitFor(() => {
    expect(screen.getByText('USER_LOGIN')).toBeInTheDocument();
  });

  expect(screen.getByText('INTEGRATION_CREATED')).toBeInTheDocument();
  expect(screen.getByText('User John Doe logged in from 127.0.0.1')).toBeInTheDocument();
  expect(screen.getByText('Created connection to Salesforce')).toBeInTheDocument();
});
