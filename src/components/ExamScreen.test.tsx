import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useExamSessionStore } from '@/stores/examSessionStore';
import { ExamScreen } from './ExamScreen';

function createMockCanvasContext(): CanvasRenderingContext2D {
  return {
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
  } as unknown as CanvasRenderingContext2D;
}

function mockCanvasRect(canvas: HTMLElement) {
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 300,
    height: 500,
    right: 300,
    bottom: 500,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

function drawStroke(canvas: HTMLElement, pointerId: number, startY: number) {
  fireEvent.pointerDown(canvas, {
    pointerId,
    pointerType: 'pen',
    button: 0,
    clientX: 100,
    clientY: startY,
    pressure: 0.5,
  });
  fireEvent.pointerMove(canvas, {
    pointerId,
    pointerType: 'pen',
    clientX: 200,
    clientY: startY + 50,
    pressure: 0.6,
  });
  fireEvent.pointerUp(canvas, {
    pointerId,
    pointerType: 'pen',
    clientX: 200,
    clientY: startY + 50,
  });
}

function getCurrentStrokes() {
  const state = useExamSessionStore.getState();
  return state.historiesByQuestion[state.currentQuestionId]?.strokes ?? [];
}

describe('ExamScreen', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useExamSessionStore.getState().resetSession();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      createMockCanvasContext(),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('初期状態では一級の先頭設問とペン（太さ：中）が選択され、設問一覧に全130問が表示される', () => {
    render(<ExamScreen />);

    expect(screen.getByText('一級')).toBeInTheDocument();
    expect(screen.getByText('（一） 1')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: '設問一覧' });
    const questionButtons = within(nav).getAllByRole('button');
    expect(questionButtons).toHaveLength(130);
    expect(
      within(nav).getByRole('button', { name: '（一） 1' }),
    ).toHaveAttribute('aria-current', 'true');
    expect(
      within(nav).getByRole('button', { name: '（九） 問2 ア' }),
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole('button', { name: '（九） 問2 コ' }),
    ).toBeInTheDocument();

    // 縦書き時に「問1」「問2」等の数字部分が縦中横クラスで囲まれていること
    const tateChuYokoDigits = nav.querySelectorAll('.tate-chu-yoko');
    expect(tateChuYokoDigits.length).toBeGreaterThan(120);

    expect(screen.getByRole('button', { name: 'ペン' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '消しゴム' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('group', { name: 'ペンの太さ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '中' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '一画戻す' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'やり直す' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '全部消す' })).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: '正解（○）' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '不正解（×）' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('採点結果サマリー')).not.toBeInTheDocument();
  });

  it('設問リストから別の設問へ切り替え、設問ごとに手書き内容と縮小プレビューを独立保持できる', () => {
    render(<ExamScreen />);

    const nav = screen.getByRole('navigation', { name: '設問一覧' });
    const q1Button = within(nav).getByRole('button', { name: '（一） 1' });
    const q9KatakanaButton = within(nav).getByRole('button', {
      name: '（九） 問2 ア',
    });

    // 初期状態では縮小プレビュー用canvasは未生成
    expect(q1Button.querySelector('canvas')).toBeNull();

    // （一）1 に1画描く → 縮小プレビュー用canvasが表示される
    const canvas1 = screen.getByLabelText('手書き解答キャンバス');
    mockCanvasRect(canvas1);
    drawStroke(canvas1, 1, 100);
    expect(getCurrentStrokes()).toHaveLength(1);
    expect(q1Button.querySelector('canvas')).not.toBeNull();

    // （九）問2 ア へ切り替える → まっさらなキャンバスに切り替わる
    fireEvent.click(q9KatakanaButton);
    expect(screen.getByLabelText('現在の設問')).toHaveTextContent('（九） 問2 ア');
    expect(q9KatakanaButton).toHaveAttribute('aria-current', 'true');
    expect(getCurrentStrokes()).toHaveLength(0);
    expect(screen.getByRole('button', { name: '一画戻す' })).toBeDisabled();

    // （九）問2 ア に2画描く
    const canvas9 = screen.getByLabelText('手書き解答キャンバス');
    mockCanvasRect(canvas9);
    drawStroke(canvas9, 2, 100);
    drawStroke(canvas9, 3, 200);
    expect(getCurrentStrokes()).toHaveLength(2);
    expect(q9KatakanaButton.querySelector('canvas')).not.toBeNull();

    // （一）1 に戻ると元の1画がそのまま保持されている
    fireEvent.click(q1Button);
    expect(screen.getByText('（一） 1')).toBeInTheDocument();
    expect(getCurrentStrokes()).toHaveLength(1);
    expect(
      useExamSessionStore.getState().historiesByQuestion['sec-9-2-q1']?.strokes,
    ).toHaveLength(2);
  });

  it('ペンと消しゴムを切り替え、それぞれ独立した太さで描画・消去できる', () => {
    render(<ExamScreen />);

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    mockCanvasRect(canvas);

    fireEvent.click(screen.getByRole('button', { name: '細' }));
    drawStroke(canvas, 1, 100);

    fireEvent.click(screen.getByRole('button', { name: '消しゴム' }));
    expect(
      screen.getByRole('group', { name: '消しゴムの太さ' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '中' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: '太' }));
    drawStroke(canvas, 2, 120);

    const strokes = getCurrentStrokes();
    expect(strokes).toHaveLength(2);
    expect(strokes[0]?.tool).toBe('pen');
    expect(strokes[0]?.widthPreset).toBe('thin');
    expect(strokes[1]?.tool).toBe('eraser');
    expect(strokes[1]?.widthPreset).toBe('thick');

    fireEvent.click(screen.getByRole('button', { name: 'ペン' }));
    expect(screen.getByRole('button', { name: '細' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: '一画戻す' }));
    expect(getCurrentStrokes()).toHaveLength(1);
    expect(getCurrentStrokes()[0]?.tool).toBe('pen');
  });

  it('描画後に全部消す→一画戻す→一画戻す→やり直すの一連の操作が正しく動作する', () => {
    render(<ExamScreen />);

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    mockCanvasRect(canvas);

    const undoButton = screen.getByRole('button', { name: '一画戻す' });
    const redoButton = screen.getByRole('button', { name: 'やり直す' });
    const clearButton = screen.getByRole('button', { name: '全部消す' });

    drawStroke(canvas, 1, 100);
    drawStroke(canvas, 2, 200);
    expect(getCurrentStrokes()).toHaveLength(2);
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeDisabled();
    expect(clearButton).toBeEnabled();

    fireEvent.click(clearButton);
    expect(getCurrentStrokes()).toHaveLength(0);
    expect(clearButton).toBeDisabled();
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeDisabled();

    fireEvent.click(undoButton);
    expect(getCurrentStrokes()).toHaveLength(2);
    expect(clearButton).toBeEnabled();
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeEnabled();

    fireEvent.click(undoButton);
    expect(getCurrentStrokes()).toHaveLength(1);

    fireEvent.click(redoButton);
    expect(getCurrentStrokes()).toHaveLength(2);

    fireEvent.click(redoButton);
    expect(getCurrentStrokes()).toHaveLength(0);
    expect(redoButton).toBeDisabled();
  });

  it('前の問題・次の問題ボタンで大問や小問をまたいで設問を切り替えられる', () => {
    render(<ExamScreen />);

    const prevButton = screen.getByRole('button', { name: '前の問題' });
    const nextButton = screen.getByRole('button', { name: '次の問題' });
    const nav = screen.getByRole('navigation', { name: '設問一覧' });

    // 先頭設問では「前の問題」が無効
    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    // 次の問題へ移動 → （一）2
    fireEvent.click(nextButton);
    expect(screen.getByText('（一） 2')).toBeInTheDocument();
    expect(prevButton).toBeEnabled();

    // 大問またぎ: （一）30 → （二）1 → （一）30
    fireEvent.click(within(nav).getByRole('button', { name: '（一） 30' }));
    expect(screen.getByText('（一） 30')).toBeInTheDocument();
    fireEvent.click(nextButton);
    expect(screen.getByText('（二） 1')).toBeInTheDocument();
    fireEvent.click(prevButton);
    expect(screen.getByText('（一） 30')).toBeInTheDocument();

    // 小問またぎ: （九）問1 10 → （九）問2 ア → （九）問1 10
    fireEvent.click(within(nav).getByRole('button', { name: '（九） 問1 10' }));
    fireEvent.click(nextButton);
    expect(screen.getByLabelText('現在の設問')).toHaveTextContent('（九） 問2 ア');
    fireEvent.click(prevButton);
    expect(screen.getByLabelText('現在の設問')).toHaveTextContent('（九） 問1 10');

    // 最終設問では「次の問題」が無効
    fireEvent.click(within(nav).getByRole('button', { name: '（九） 問2 コ' }));
    expect(screen.getByLabelText('現在の設問')).toHaveTextContent('（九） 問2 コ');
    expect(nextButton).toBeDisabled();
    expect(prevButton).toBeEnabled();
  });

  it('採点モードでは操作パネルを非表示にしキャンバスを閲覧専用にするが、設問移動は継続できる', () => {
    render(<ExamScreen mode="grading" />);

    expect(screen.queryByRole('button', { name: 'ペン' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '消しゴム' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '一画戻す' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'やり直す' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '全部消す' })).not.toBeInTheDocument();

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    expect(canvas).toHaveAttribute('aria-readonly', 'true');
    mockCanvasRect(canvas);
    drawStroke(canvas, 1, 100);
    expect(getCurrentStrokes()).toHaveLength(0);

    // 設問リスト・前後ボタンによる移動は引き続き機能する
    fireEvent.click(screen.getByRole('button', { name: '次の問題' }));
    expect(screen.getByLabelText('現在の設問')).toHaveTextContent('（一） 2');

    const nav = screen.getByRole('navigation', { name: '設問一覧' });
    fireEvent.click(within(nav).getByRole('button', { name: '（九） 問2 ア' }));
    expect(screen.getByLabelText('現在の設問')).toHaveTextContent('（九） 問2 ア');
  });

  it('採点モードで○/×ボタンによる問題ごとの正誤入力と設問リストへの反映・解除ができる', () => {
    render(<ExamScreen mode="grading" />);

    const nav = screen.getByRole('navigation', { name: '設問一覧' });
    const q1Item = within(nav).getByRole('button', { name: '（一） 1' });
    const q2Item = within(nav).getByRole('button', { name: '（一） 2' });
    const correctButton = screen.getByRole('button', { name: '正解（○）' });
    const incorrectButton = screen.getByRole('button', { name: '不正解（×）' });

    expect(correctButton).toHaveAttribute('aria-pressed', 'false');
    expect(incorrectButton).toHaveAttribute('aria-pressed', 'false');
    expect(q1Item).not.toHaveAttribute('data-grade');

    // （一）1 を ○ にする
    fireEvent.click(correctButton);
    expect(correctButton).toHaveAttribute('aria-pressed', 'true');
    expect(q1Item).toHaveAttribute('data-grade', 'correct');
    expect(q1Item).toHaveTextContent('○');

    // （一）2 へ移動して × にする
    fireEvent.click(screen.getByRole('button', { name: '次の問題' }));
    expect(correctButton).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(incorrectButton);
    expect(incorrectButton).toHaveAttribute('aria-pressed', 'true');
    expect(q2Item).toHaveAttribute('data-grade', 'incorrect');
    expect(q2Item).toHaveTextContent('×');
    expect(q1Item).toHaveAttribute('data-grade', 'correct');

    // （一）1 に戻ると ○ 状態が保持されており、再押下で解除できる
    fireEvent.click(q1Item);
    expect(correctButton).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(correctButton);
    expect(correctButton).toHaveAttribute('aria-pressed', 'false');
    expect(q1Item).not.toHaveAttribute('data-grade');
  });

  it('正誤入力に応じてメイン画面の合計・大問・小問スコアと設問リストの各スコアが動的に更新される', () => {
    render(<ExamScreen mode="grading" />);

    const summary = screen.getByLabelText('採点結果サマリー');
    const nav = screen.getByRole('navigation', { name: '設問一覧' });
    const correctButton = screen.getByRole('button', { name: '正解（○）' });
    const incorrectButton = screen.getByRole('button', { name: '不正解（×）' });

    // 初期状態（（一）1）
    expect(summary).toHaveTextContent('合計 0/200');
    expect(summary).toHaveTextContent('（一） 0/30');
    expect(nav.querySelector('[data-score-section="sec-1"]')).toHaveTextContent('0/30');
    expect(nav.querySelector('[data-score-section="sec-4"]')).toHaveTextContent('0/30');
    expect(nav.querySelector('[data-score-section="sec-4-1"]')).toHaveTextContent('0/20');
    expect(nav.querySelector('[data-score-section="sec-4-2"]')).toHaveTextContent('0/10');

    // （一）1（1点）を正解にする
    fireEvent.click(correctButton);
    expect(summary).toHaveTextContent('合計 1/200');
    expect(summary).toHaveTextContent('（一） 1/30');
    expect(nav.querySelector('[data-score-section="sec-1"]')).toHaveTextContent('1/30');

    // （四）問1 1（2点）へ移動して正解にする
    fireEvent.click(within(nav).getByRole('button', { name: '（四） 問1 1' }));
    const headerSubBox = document.querySelector('[data-subsection-box="header"]');
    expect(headerSubBox).toHaveTextContent('問1');
    expect(headerSubBox).toHaveClass('border');
    const listSubBox = nav.querySelector(
      '[data-score-section="sec-4-1"] [data-subsection-box="list"]',
    );
    expect(listSubBox).toHaveTextContent('問1');
    expect(listSubBox).toHaveClass('border');

    fireEvent.click(correctButton);
    expect(summary).toHaveTextContent('合計 3/200');
    expect(summary).toHaveTextContent('（四） 2/30');
    expect(summary).toHaveTextContent('問1 2/20');
    expect(nav.querySelector('[data-score-section="sec-4"]')).toHaveTextContent('2/30');
    expect(nav.querySelector('[data-score-section="sec-4-1"]')).toHaveTextContent('2/20');

    // （四）問2 1（2点）へ移動して正解→不正解へ変更
    fireEvent.click(within(nav).getByRole('button', { name: '（四） 問2 1' }));
    fireEvent.click(correctButton);
    expect(summary).toHaveTextContent('合計 5/200');
    expect(summary).toHaveTextContent('（四） 4/30');
    expect(summary).toHaveTextContent('問2 2/10');
    expect(nav.querySelector('[data-score-section="sec-4"]')).toHaveTextContent('4/30');
    expect(nav.querySelector('[data-score-section="sec-4-2"]')).toHaveTextContent('2/10');

    fireEvent.click(incorrectButton);
    expect(summary).toHaveTextContent('合計 3/200');
    expect(summary).toHaveTextContent('（四） 2/30');
    expect(summary).toHaveTextContent('問2 0/10');
    expect(nav.querySelector('[data-score-section="sec-4"]')).toHaveTextContent('2/30');
    expect(nav.querySelector('[data-score-section="sec-4-2"]')).toHaveTextContent('0/10');
  });
});
