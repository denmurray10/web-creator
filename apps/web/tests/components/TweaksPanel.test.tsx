// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TweaksPanel, type TweaksKnob } from '../../src/components/TweaksPanel';
import { I18nProvider } from '../../src/i18n';

const KNOBS: TweaksKnob[] = [
  {
    id: 'tw-accent',
    label: 'Accent',
    kind: 'swatch',
    options: [
      { value: '#c96442', label: 'rust' },
      { value: '#2c4d8e', label: 'cobalt' },
    ],
    value: '#c96442',
  },
  {
    id: 'tw-scale',
    label: 'Type scale',
    kind: 'seg',
    options: [
      { value: '0.85', label: 'Compact' },
      { value: '1', label: 'Normal' },
      { value: '1.15', label: 'Generous' },
    ],
    value: '1',
  },
];

function renderPanel(overrides: Partial<Parameters<typeof TweaksPanel>[0]> = {}) {
  const handlers = {
    onSet: vi.fn(),
    onReset: vi.fn(),
    onBakeIn: vi.fn(),
    onClose: vi.fn(),
  };
  render(
    <I18nProvider initial="en">
      <TweaksPanel knobs={KNOBS} {...handlers} {...overrides} />
    </I18nProvider>,
  );
  return handlers;
}

afterEach(cleanup);

describe('TweaksPanel', () => {
  it('renders one row per knob with the active option checked', () => {
    renderPanel();
    expect(screen.getByTestId('tweaks-panel')).toBeTruthy();
    expect(
      screen.getByTestId('tweaks-swatch-tw-accent-#c96442').getAttribute('aria-checked'),
    ).toBe('true');
    expect(
      screen.getByTestId('tweaks-swatch-tw-accent-#2c4d8e').getAttribute('aria-checked'),
    ).toBe('false');
    expect(screen.getByTestId('tweaks-seg-tw-scale-1').getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('Compact')).toBeTruthy();
  });

  it('reports swatch and segment picks through onSet', () => {
    const handlers = renderPanel();
    fireEvent.click(screen.getByTestId('tweaks-swatch-tw-accent-#2c4d8e'));
    expect(handlers.onSet).toHaveBeenCalledWith('tw-accent', '#2c4d8e');
    fireEvent.click(screen.getByTestId('tweaks-seg-tw-scale-1.15'));
    expect(handlers.onSet).toHaveBeenCalledWith('tw-scale', '1.15');
  });

  it('wires reset, bake-in, and close actions', () => {
    const handlers = renderPanel();
    fireEvent.click(screen.getByTestId('tweaks-reset'));
    expect(handlers.onReset).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('tweaks-bake-in'));
    expect(handlers.onBakeIn).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
  });

  it('disables bake-in when the send channel is unavailable', () => {
    const handlers = renderPanel({ bakeInDisabled: true });
    const bakeIn = screen.getByTestId('tweaks-bake-in') as HTMLButtonElement;
    expect(bakeIn.disabled).toBe(true);
    fireEvent.click(bakeIn);
    expect(handlers.onBakeIn).not.toHaveBeenCalled();
  });
});
