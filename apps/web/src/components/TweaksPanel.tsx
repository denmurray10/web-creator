import { Button } from '@open-design/components';
import { useT } from '../i18n';
import { Icon } from './Icon';
import styles from './TweaksPanel.module.css';

export type TweaksKnobKind = 'swatch' | 'seg';

export interface TweaksKnobOption {
  value: string;
  label: string;
}

/**
 * One adjustable knob scraped from a tweaks-template artifact's `.tw-panel`
 * by the srcDoc bridge (see `injectTweaksBridge` in `runtime/srcdoc.ts`).
 * `swatch` knobs carry color values; `seg` knobs are segmented choices.
 */
export interface TweaksKnob {
  id: string;
  label: string;
  kind: TweaksKnobKind;
  options: TweaksKnobOption[];
  value: string | null;
}

type Props = {
  knobs: TweaksKnob[];
  onSet: (id: string, value: string) => void;
  onReset: () => void;
  onBakeIn: () => void;
  onClose: () => void;
  bakeInDisabled?: boolean;
};

/**
 * Host-rendered tweaks panel. The artifact's own in-iframe panel stays
 * hidden while this panel drives; every change round-trips through the
 * srcDoc bridge (`od:tweaks-set`) so the artifact's handlers apply and
 * persist state exactly as an in-panel click would.
 */
export function TweaksPanel({ knobs, onSet, onReset, onBakeIn, onClose, bakeInDisabled }: Props) {
  const t = useT();
  return (
    <aside className={styles.panel} data-testid="tweaks-panel" aria-label={t('fileViewer.tweaks')}>
      <header className={styles.head}>
        <span className={styles.title}>{t('fileViewer.tweaks')}</span>
        <button
          type="button"
          className={styles.close}
          aria-label={t('common.close')}
          title={t('common.close')}
          onClick={onClose}
        >
          <Icon name="close" size={14} />
        </button>
      </header>
      <div className={styles.body}>
        {knobs.map((knob) => (
          <div key={knob.id} className={styles.row}>
            <span className={styles.label}>{knob.label || knob.id}</span>
            {knob.kind === 'swatch' ? (
              <div className={styles.swatches} role="radiogroup" aria-label={knob.label || knob.id}>
                {knob.options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={styles.swatch}
                    style={{ backgroundColor: option.value }}
                    role="radio"
                    aria-checked={knob.value === option.value}
                    aria-label={option.label}
                    title={option.label}
                    data-testid={`tweaks-swatch-${knob.id}-${option.value}`}
                    onClick={() => onSet(knob.id, option.value)}
                  />
                ))}
              </div>
            ) : (
              <div className={styles.seg} role="radiogroup" aria-label={knob.label || knob.id}>
                {knob.options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={styles.segOption}
                    role="radio"
                    aria-checked={knob.value === option.value}
                    data-testid={`tweaks-seg-${knob.id}-${option.value}`}
                    onClick={() => onSet(knob.id, option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <footer className={styles.foot}>
        <Button variant="ghost" onClick={onReset} data-testid="tweaks-reset">
          {t('fileViewer.tweaksReset')}
        </Button>
        <Button
          variant="primary"
          onClick={onBakeIn}
          disabled={bakeInDisabled}
          data-testid="tweaks-bake-in"
          title={t('fileViewer.tweaksBakeInHint')}
        >
          {t('fileViewer.tweaksBakeIn')}
        </Button>
      </footer>
    </aside>
  );
}
