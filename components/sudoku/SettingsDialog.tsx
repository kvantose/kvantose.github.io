import { useEffect } from "react";
import type { AppSettings } from "../../features/sudoku/model/sudoku.types";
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
          <div><span className={styles.eyebrow}>ПОД СЕБЯ</span><h2 id="settings-title">Настройки</h2></div>
          <button className={styles.iconButton} onClick={onClose} aria-label="Закрыть настройки" autoFocus>
            <CloseIcon />
          </button>
        </header>

        <div className={styles.settingsBody}>
          <fieldset className={styles.settingGroup}>
            <legend>Оформление</legend>
            <div className={styles.segmented}>
              {(["system", "light", "dark"] as const).map((theme) => (
                <button
                  key={theme}
                  className={settings.theme === theme ? styles.segmentActive : ""}
                  onClick={() => onChange({ ...settings, theme })}
                  aria-pressed={settings.theme === theme}
                >
                  {theme === "system" ? "Система" : theme === "light" ? "Светлая" : "Тёмная"}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.settingGroup}>
            <legend>Проверка ошибок</legend>
            <div className={styles.segmented}>
              <button
                className={settings.errorMode === "conflicts" ? styles.segmentActive : ""}
                onClick={() => onChange({ ...settings, errorMode: "conflicts" })}
                aria-pressed={settings.errorMode === "conflicts"}
              >Только конфликты</button>
              <button
                className={settings.errorMode === "instant" ? styles.segmentActive : ""}
                onClick={() => onChange({ ...settings, errorMode: "instant" })}
                aria-pressed={settings.errorMode === "instant"}
              >Сразу</button>
            </div>
          </fieldset>

          <div className={styles.settingRows}>
            <Toggle
              checked={settings.highlightMatches}
              onChange={() => onChange({ ...settings, highlightMatches: !settings.highlightMatches })}
              label="Одинаковые цифры"
              description="Подсвечивать совпадения на поле"
            />
            <Toggle
              checked={settings.autoRemoveNotes}
              onChange={() => onChange({ ...settings, autoRemoveNotes: !settings.autoRemoveNotes })}
              label="Очищать заметки"
              description="Убирать введённую цифру у соседей"
            />
            <Toggle
              checked={settings.hintsEnabled}
              onChange={() => onChange({ ...settings, hintsEnabled: !settings.hintsEnabled })}
              label="Подсказки"
              description="Разрешить заполнение выбранной клетки"
            />
            <Toggle
              checked={settings.sound}
              onChange={() => onChange({ ...settings, sound: !settings.sound })}
              label="Звук"
              description="Тихий отклик при вводе"
            />
          </div>
        </div>
        <button className={styles.primaryButton} onClick={onClose}>Готово</button>
      </section>
    </div>
  );
}

