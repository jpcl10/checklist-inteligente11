import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import AppRouter from '../AppRouter';
import { useAuthStore } from '../store/authStore';
import i18n from '../i18n';

describe('Fluxo por etapas e proteção de rota', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    i18n.changeLanguage('pt-BR');
  });

  it('redireciona para /login quando não autenticado', async () => {
    window.history.pushState({}, '', '/upload');
    render(<AppRouter />);
    const heading = await screen.findByRole('heading', { name: 'Entrar' });
    expect(heading).toBeDefined();
  });

  it('acessa /company quando autenticado e exibe descrição', async () => {
    useAuthStore.getState().setAuth('token-test', 'admin');
    window.history.pushState({}, '', '/company');
    render(<AppRouter />);
    expect(await screen.findByText('Descrição do Estabelecimento')).toBeDefined();
    expect(await screen.findByText('Descrição Geral')).toBeDefined();
  });
});
