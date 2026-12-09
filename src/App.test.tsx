import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACTIVE_EXAM_STORAGE_KEY,
  useExamSessionStore,
} from '@/stores/examSessionStore';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useExamSessionStore.getState().resetSession();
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

  it('「試験を解く」ボタンを押すと手書きキャンバス・操作ボタン・設問一覧のある試験画面へ遷移する', () => {
    const { container } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '試験を解く' }));

    expect(screen.queryByRole('button', { name: '試験を解く' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('手書き解答キャンバス')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '設問一覧' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ペン' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '消しゴム' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '一画戻す' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'やり直す' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '全部消す' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '採点する' })).toBeInTheDocument();
    expect(screen.getByText(/非公式の学習補助ツールです/)).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('select-none', 'no-touch-select');
  });

  it('「採点する」押下で確認ウィンドウを表示し、「いいえ」で戻り「はい」で閲覧専用の採点画面へ遷移する', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '試験を解く' }));
    fireEvent.click(screen.getByRole('button', { name: '採点する' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('試験を終了して、自己採点へ移りますか？');

    // 「いいえ」→ ダイアログが閉じて試験画面のまま
    fireEvent.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '採点する' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ペン' })).toBeInTheDocument();

    // 再度「採点する」→「はい」で採点画面へ遷移
    fireEvent.click(screen.getByRole('button', { name: '採点する' }));
    fireEvent.click(screen.getByRole('button', { name: 'はい' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '採点する' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ペン' })).not.toBeInTheDocument();
    expect(screen.getByText('自己採点')).toBeInTheDocument();
    expect(screen.getByLabelText('手書き解答キャンバス')).toHaveAttribute(
      'aria-readonly',
      'true',
    );
    expect(screen.getByRole('navigation', { name: '設問一覧' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '次の問題' })).toBeInTheDocument();
  });

  it('再読み込み時に直前が試験画面だった場合はトップ画面を経由せず試験画面を直接表示する', async () => {
    window.localStorage.setItem(
      ACTIVE_EXAM_STORAGE_KEY,
      JSON.stringify({
        state: {
          phase: 'exam',
          templateId: 'preset-kanken-1',
          currentQuestionId: 'sec-2-main-q3',
          strokesByQuestion: {},
        },
        version: 2,
      }),
    );

    await useExamSessionStore.persist.rehydrate();
    render(<App />);

    expect(screen.queryByRole('button', { name: '試験を解く' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '採点する' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ペン' })).toBeInTheDocument();
    expect(screen.getByText('（二） 3')).toBeInTheDocument();
  });

  it('再読み込み時に直前が採点画面だった場合はトップ画面を経由せず採点画面を直接表示する', async () => {
    window.localStorage.setItem(
      ACTIVE_EXAM_STORAGE_KEY,
      JSON.stringify({
        state: {
          phase: 'grading',
          templateId: 'preset-kanken-1',
          currentQuestionId: 'sec-9-2-q1',
          strokesByQuestion: {},
        },
        version: 2,
      }),
    );

    await useExamSessionStore.persist.rehydrate();
    render(<App />);

    expect(screen.queryByRole('button', { name: '試験を解く' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '採点する' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ペン' })).not.toBeInTheDocument();
    expect(screen.getByText('自己採点')).toBeInTheDocument();
    expect(screen.getByText('（九） 問2 ア')).toBeInTheDocument();
    expect(screen.getByLabelText('手書き解答キャンバス')).toHaveAttribute(
      'aria-readonly',
      'true',
    );
  });
});
