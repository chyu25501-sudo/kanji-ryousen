import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useExamSessionStore } from '@/stores/examSessionStore';
import { createInitialCanvasHistory } from '@/utils/canvasHistory';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useExamSessionStore.setState({
      ...createInitialCanvasHistory(),
      activeTool: 'pen',
      penWidth: 'medium',
      eraserWidth: 'medium',
      storageError: null,
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      fillStyle: '',
      globalCompositeOperation: 'source-over' as GlobalCompositeOperation,
    } as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('トップ画面にツール名・免責表記・「試験を解く」ボタンを表示する', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: '漢字撩戦' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '試験を解く' })).toBeInTheDocument();
    expect(screen.getByText(/非公式の学習補助ツールです/)).toBeInTheDocument();
  });

  it('「試験を解く」ボタンを押すと手書きキャンバスと操作ボタンのある試験画面へ遷移する', () => {
    const { container } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '試験を解く' }));

    expect(screen.queryByRole('button', { name: '試験を解く' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('手書き解答キャンバス')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ペン' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '消しゴム' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '一画戻す' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'やり直す' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '全部消す' })).toBeInTheDocument();
    expect(screen.getByText(/非公式の学習補助ツールです/)).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('select-none', 'no-touch-select');
  });
});
