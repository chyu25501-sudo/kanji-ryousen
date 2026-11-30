import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('ツール名と非公式ツールである旨の免責表記を表示する', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: '漢字撩戦' })).toBeInTheDocument();
    expect(
      screen.getByText(/非公式の学習補助ツールです/),
    ).toBeInTheDocument();
  });
});
