import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { About } from './About';

test('renderiza a página Sobre com proposta de valor, fluxo operacional e retorno ao sandbox', () => {
  render(
    <MemoryRouter>
      <About darkMode={true} setDarkMode={vi.fn()} />
    </MemoryRouter>,
  );

  expect(document.getElementById('overview')).toBeInTheDocument();
  expect(screen.getByText('00 // OVERVIEW & PROPOSTA DE VALOR')).toBeInTheDocument();
  expect(
    screen.getByText('CHEGA DE SCRIPTS FRÁGEIS E TAXA POR EVENTO'),
  ).toBeInTheDocument();

  expect(screen.getByText('VAL-01')).toBeInTheDocument();
  expect(screen.getByText('VAL-02')).toBeInTheDocument();
  expect(screen.getByText('VAL-03')).toBeInTheDocument();
  expect(screen.getByText('VAL-04')).toBeInTheDocument();

  expect(screen.getByText('01 · INGESTÃO')).toBeInTheDocument();
  expect(screen.getByText('02 · TRANSFORMAÇÃO')).toBeInTheDocument();
  expect(screen.getByText('03 · ORQUESTRAÇÃO')).toBeInTheDocument();
  expect(screen.getByText('04 · AUDITORIA')).toBeInTheDocument();

  const homeLink = screen.getByRole('link', { name: 'INÍCIO' });
  expect(homeLink).toHaveAttribute('href', '/');

  const sandboxLink = screen.getByRole('link', { name: /ACESSAR SANDBOX/i });
  expect(sandboxLink).toHaveAttribute('href', '/');
});
