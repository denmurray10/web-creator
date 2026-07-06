// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuestionsPanel } from '../../src/components/QuestionsPanel';
import type { QuestionForm } from '../../src/artifacts/question-form';

// Four optional text questions — the baseline paged walk.
const form: QuestionForm = {
  id: 'discovery',
  title: 'A few quick questions',
  questions: [
    { id: 'q1', label: 'What is it about?', type: 'text' },
    { id: 'q2', label: 'Who is the audience?', type: 'text' },
    { id: 'q3', label: 'How long?', type: 'text' },
    { id: 'q4', label: 'What style?', type: 'text' },
  ],
};

// A single-select lead question drives the auto-advance behaviour.
const radioForm: QuestionForm = {
  id: 'discovery',
  title: 'A few quick questions',
  questions: [
    {
      id: 'output',
      label: 'What are we making?',
      type: 'radio',
      options: [
        { label: 'Deck', value: 'Deck' },
        { label: 'Landing', value: 'Landing' },
      ],
    },
    { id: 'notes', label: 'Anything else?', type: 'text' },
  ],
};

function fieldCount() {
  return document.querySelectorAll('.qf-field').length;
}

function progressLabel() {
  return document.querySelector('.questions-progress-label')?.textContent ?? null;
}

function textInputAt(index: number): HTMLInputElement {
  const input = document.querySelectorAll<HTMLInputElement>('.qf-input')[index];
  if (!input) throw new Error(`expected text input at index ${index}`);
  return input;
}

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.useRealTimers();
});

describe('QuestionsPanel paged (Typeform) navigation', () => {
  it('shows one question at a time with a progress indicator', () => {
    render(<QuestionsPanel form={form} interactive generating={false} onSubmit={() => {}} />);

    // Exactly one question is on screen — the first — not the whole stack.
    expect(fieldCount()).toBe(1);
    expect(screen.getByText('What is it about?')).toBeTruthy();
    expect(screen.queryByText('Who is the audience?')).toBeNull();
    expect(progressLabel()).toBe('1 of 4');
  });

  it('advances with Next and returns with Back', () => {
    render(<QuestionsPanel form={form} interactive generating={false} onSubmit={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Who is the audience?')).toBeTruthy();
    expect(progressLabel()).toBe('2 of 4');
    // Still one question rendered — the previous one is gone, not stacked.
    expect(fieldCount()).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('What is it about?')).toBeTruthy();
    expect(progressLabel()).toBe('1 of 4');
  });

  it('auto-advances after a single-select pick', () => {
    vi.useFakeTimers();
    render(<QuestionsPanel form={radioForm} interactive generating={false} onSubmit={() => {}} />);

    expect(screen.getByText('What are we making?')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Deck'));

    // The pick schedules an advance; it lands after the short delay.
    act(() => {
      vi.advanceTimersByTime(260);
    });
    expect(screen.getByText('Anything else?')).toBeTruthy();
    expect(progressLabel()).toBe('2 of 2');
  });

  it('enables Continue only on the last step', () => {
    render(<QuestionsPanel form={form} interactive generating={false} onSubmit={() => {}} />);

    const continueBtn = () => screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement;
    // Not the last step → Continue disabled even though the fields are optional.
    expect(continueBtn().disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    // Last step (4 of 4) → no Next button, Continue enabled.
    expect(progressLabel()).toBe('4 of 4');
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    expect(continueBtn().disabled).toBe(false);
  });

  it('renders an already-answered form in full (no paging)', () => {
    render(
      <QuestionsPanel
        form={form}
        interactive={false}
        generating={false}
        submittedAnswers={{ q1: 'x', q2: 'y', q3: 'z', q4: 'w' }}
        onSubmit={() => {}}
      />,
    );

    // Historical review shows every answer at once, with no progress stepper.
    expect(fieldCount()).toBe(4);
    expect(progressLabel()).toBeNull();
  });

  it('restores the in-progress answer when the same occurrence remounts', () => {
    const props = {
      form,
      formKey: 'conv-1:assistant-1',
      interactive: true,
      generating: false,
      onSubmit: vi.fn(),
    } as const;

    const first = render(<QuestionsPanel {...props} />);
    fireEvent.change(textInputAt(0), { target: { value: 'open design' } });
    first.unmount();

    render(<QuestionsPanel {...props} />);
    expect(textInputAt(0).value).toBe('open design');
  });

  it('clears the restored draft after submitting', () => {
    const onSubmit = vi.fn();
    const props = {
      form,
      formKey: 'conv-1:assistant-2',
      interactive: true,
      generating: false,
      onSubmit,
    } as const;

    const first = render(<QuestionsPanel {...props} />);
    fireEvent.change(textInputAt(0), { target: { value: 'open design' } });
    // Walk to the last step, then Continue submits.
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    first.unmount();

    render(<QuestionsPanel {...props} />);
    expect(textInputAt(0).value).toBe('');
  });

  it('auto-submits only after the 10 minute countdown elapses', () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn();

    render(
      <QuestionsPanel
        form={form}
        formKey="conv-1:assistant-3"
        interactive
        generating={false}
        onSubmit={onSubmit}
      />,
    );

    expect(document.querySelector('.questions-skip-timer')?.textContent).toBe('10:00');

    act(() => {
      vi.advanceTimersByTime(2 * 60 * 1000);
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.querySelector('.questions-skip-timer')?.textContent).toBe('8:00');

    act(() => {
      vi.advanceTimersByTime(8 * 60 * 1000);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toContain('[form answers — discovery]');
  });
});
