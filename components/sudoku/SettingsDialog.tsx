import { useEffect } from "react";
import type { AppSettings } from "../../features/sudoku/model/sudoku.types";
import { RU } from "../../shared/i18n/ru";
import { CloseIcon } from "./Icons";
import styles from "./Sudoku.module.css";

type Props = {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onClose: () => void;
};

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
}) {
  return (
    <label className={styles.settingRow}>
      <span><strong>{label}</strong><small>{description}</small></span>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className={styles.switchTrack} aria-hidden="true"><i /></span>
    </label>
  );
}

export function SettingsDialog({ settings, onChange, onClose }: Props) {
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div className={styles.modalBackdrop} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        className={styles.settingsDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <header className={styles.dialogHeader}>
          <div><span className={styles.eyebrow}>{RU.settings.eyebrow}</span><h2 id="settings-title">{RU.common.settings}</h2></div>
          <button className={styles.iconButton} onClick={onClose} aria-label={RU.common.closeSettings} autoFocus>
            <CloseIcon />
          </button>
        </header>

        <div className={styles.settingsBody}>
          <fieldset className={styles.settingGroup}>
            <legend>{RU.settings.appearance}</legend>
            <div className={styles.segmented}>
              {(["system", "light", "dark"] as const).map((theme) => (
                <button
                  key={theme}
                  className={settings.theme === theme ? styles.segmentActive : ""}
                  onClick={() => onChange({ ...settings, theme })}
                  aria-pressed={settings.theme === theme}
                >
                  {theme === "system" ? RU.settings.system : theme === "light" ? RU.settings.light : RU.settings.dark}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.settingGroup}>
            <legend>{RU.settings.errorChecking}</legend>
            <div className={styles.segmented}>
              <button
                className={settings.errorMode === "conflicts" ? styles.segmentActive : ""}
                onClick={() => onChange({ ...settings, errorMode: "conflicts" })}
                aria-pressed={settings.errorMode === "conflicts"}
              >{RU.settings.conflicts}</button>
              <button
                className={settings.errorMode === "instant" ? styles.segmentActive : ""}
                onClick={() => onChange({ ...settings, errorMode: "instant" })}
                aria-pressed={settings.errorMode === "instant"}
              >{RU.settings.instant}</button>
            </div>
          </fieldset>

          <div className={styles.settingRows}>
            <Toggle
              checked={settings.highlightMatches}
              onChange={() => onChange({ ...settings, highlightMatches: !settings.highlightMatches })}
              label={RU.settings.matchingNumbers}
              description={RU.settings.matchingNumbersDescription}
            />
            <Toggle
              checked={settings.autoRemoveNotes}
              onChange={() => onChange({ ...settings, autoRemoveNotes: !settings.autoRemoveNotes })}
              label={RU.settings.clearNotes}
              description={RU.settings.clearNotesDescription}
            />
            <Toggle
              checked={settings.hintsEnabled}
              onChange={() => onChange({ ...settings, hintsEnabled: !settings.hintsEnabled })}
              label={RU.settings.hints}
              description={RU.settings.hintsDescription}
            />
            <Toggle
              checked={settings.hideUsedInBox}
              onChange={() => onChange({ ...settings, hideUsedInBox: !settings.hideUsedInBox })}
              label={RU.settings.hideUsedInBox}
              description={RU.settings.hideUsedInBoxDescription}
            />
            <Toggle
              checked={settings.sound}
              onChange={() => onChange({ ...settings, sound: !settings.sound })}
              label={RU.settings.sound}
              description={RU.settings.soundDescription}
            />
          </div>
        </div>
        <button className={styles.primaryButton} onClick={onClose}>{RU.settings.save}</button>
      </section>
    </div>
  );
}
