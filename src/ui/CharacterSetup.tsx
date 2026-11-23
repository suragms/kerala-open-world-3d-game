import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Footprints,
  PersonStanding,
  RotateCw,
  Ruler,
  Shirt,
} from "lucide-react";
import { ScenePreview } from "./ScenePreview";
import type { AvatarStyle, Gender } from "../types";
import { useState } from "react";
import type { CharacterMotion } from "../game/character";

export function CharacterSetup({
  avatar,
  gender,
  onGender,
  onChange,
  onBack,
  onContinue,
}: {
  avatar: AvatarStyle;
  gender: Gender | null;
  onGender: (g: Gender) => void;
  onChange: (a: AvatarStyle) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const [animation, setAnimation] = useState<CharacterMotion>("idle");
  const [rotation, setRotation] = useState(0.2);
  const palettes: [string, string, string[]][] = [
    [
      "skin",
      "Skin tone",
      ["#d7a47d", "#b98055", "#a96c48", "#825036", "#603b2a"],
    ],
    ["shirt", "Top", ["#e8dfc5", "#3e6258", "#a66a4d", "#859daa", "#333c3b"]],
    [
      "pants",
      "Trousers",
      ["#40544b", "#d1bd94", "#3b454e", "#826e5b", "#272a28"],
    ],
    ["shoes", "Footwear", ["#3a2e27", "#e3dbbf", "#1e2829", "#8c6a43"]],
  ];
  return (
    <main className="setup-screen character-screen">
      <section className="setup-form">
        <div className="character-form-bar">
          <button className="text-button back-link" onClick={onBack}>
            <ArrowLeft size={16} /> Back to home
          </button>
          <div className="step-label">
            <span>01</span> YOUR CHARACTER <i /> 02{" "}
            <span className="muted"> YOUR STARTING POINT</span>
          </div>
        </div>

        <div className="character-intro">
          <span className="eyebrow">EVERY JOURNEY BEGINS WITH YOU</span>
          <h1>
            Make this
            <br />
            journey yours.
          </h1>
          <p className="lead">
            A familiar face. A favourite outfit.
            <br />
            Your own way to explore Kerala.
          </p>
        </div>

        <div className="character-card">
          <fieldset className="avatar-choices">
            <legend>
              <span>SELECT YOUR AVATAR</span>
              <em>Required</em>
            </legend>
            <div className="avatar-choice-grid">
              {(["male", "female"] as const).map((g) => (
                <button
                  type="button"
                  key={g}
                  className={`avatar-choice ${gender === g ? "active" : ""}`}
                  onClick={() => onGender(g)}
                  aria-pressed={gender === g}
                >
                  <span className="avatar-choice-figure">
                    <span className={`avatar-mini ${g}`}>
                      <PersonStanding size={33} strokeWidth={1.3} />
                    </span>
                  </span>
                  <span className="avatar-choice-copy">
                    <strong>
                      {g === "male" ? "Male avatar" : "Female avatar"}
                    </strong>
                    <small>
                      {g === "male"
                        ? "Easygoing. Ready to explore."
                        : "Curious. Ready for the road."}
                    </small>
                  </span>
                  <span className="radio-ring">
                    {gender === g ? <Check size={12} /> : null}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <div
            className={`customization ${!gender ? "disabled-options" : ""}`}
          >
            <div className="subsection-label">
              <Shirt size={15} /> MAKE IT YOUR OWN <em>Optional</em>
            </div>
            <div className="option-rows">
              <div className="select-row">
                <label htmlFor="outfit">Outfit</label>
                <span className="select-shell">
                  <select
                    id="outfit"
                    value={avatar.outfit ?? "casual"}
                    disabled={!gender}
                    onChange={(e) =>
                      onChange({
                        ...avatar,
                        outfit: e.target.value as AvatarStyle["outfit"],
                      })
                    }
                  >
                    <option value="casual">Everyday · short sleeves</option>
                    <option value="field">Explorer · rolled sleeves</option>
                  </select>
                  <ChevronDown size={15} aria-hidden />
                </span>
              </div>
              <div className="select-row">
                <label htmlFor="hair">Hairstyle</label>
                <span className="select-shell">
                  <select
                    id="hair"
                    value={avatar.hair}
                    disabled={!gender}
                    onChange={(e) =>
                      onChange({
                        ...avatar,
                        hair: e.target.value as AvatarStyle["hair"],
                      })
                    }
                  >
                    <option value="short">Short &amp; natural</option>
                    <option value="curly">Textured curls</option>
                    <option value="long">Long &amp; flowing</option>
                  </select>
                  <ChevronDown size={15} aria-hidden />
                </span>
              </div>
            </div>
            <div className="swatch-grid">
              {palettes.map(([key, label, colors]) => (
                <div className="swatch-row" key={key}>
                  <span>{label}</span>
                  <div role="group" aria-label={label}>
                    {colors.map((color, i) => (
                      <button
                        disabled={!gender}
                        key={color}
                        className={`swatch ${avatar[key as keyof AvatarStyle] === color ? "active" : ""}`}
                        style={{ backgroundColor: color }}
                        aria-label={`${label} option ${i + 1}`}
                        aria-pressed={avatar[key as keyof AvatarStyle] === color}
                        onClick={() => onChange({ ...avatar, [key]: color })}
                      >
                        {avatar[key as keyof AvatarStyle] === color ? (
                          <Check
                            size={12}
                            color={
                              [
                                "#e8dfc5",
                                "#d1bd94",
                                "#e3dbbf",
                                "#d7a47d",
                              ].includes(color)
                                ? "#375044"
                                : "#fff9eb"
                            }
                          />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="character-actions">
          <button
            className="primary wide"
            disabled={!gender}
            onClick={onContinue}
          >
            Continue <ArrowRight size={18} />
          </button>
          {!gender ? (
            <p className="selection-note">Choose an avatar to continue.</p>
          ) : (
            <p className="selection-note">
              <Check size={12} /> Your character preferences are saved on this
              device.
            </p>
          )}
        </div>
      </section>

      <section className="character-stage">
        <div className="stage-frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="stage-title">
          <div className="stage-heading">
            <span className="eyebrow">YOUR EXPLORER</span>
            <strong>
              {gender
                ? `${gender === "male" ? "Male" : "Female"} explorer`
                : "Choose your explorer"}
            </strong>
          </div>
          <span className="pill">
            <i /> 3D PREVIEW
          </span>
        </div>
        <div className="stage-specs" aria-label="Character summary">
          <span>
            <Ruler size={12} />
            {gender ? `${gender === "male" ? "1.88" : "1.77"} m` : "Height"}
          </span>
          <span>
            <Shirt size={12} />
            {avatar.outfit === "field" ? "Explorer outfit" : "Everyday outfit"}
          </span>
          <span>
            {avatar.hair.charAt(0).toUpperCase() + avatar.hair.slice(1)} hair
          </span>
        </div>
        <ScenePreview
          avatar={gender ? avatar : null}
          animation={animation}
          rotation={rotation}
        />
        <div className="preview-annotation">
          <span className="fine-rule" />
          <RotateCw size={14} />
          <span>Drag to rotate · live 3D</span>
        </div>
        <div
          className="preview-controls"
          aria-label="Character preview controls"
        >
          <div role="group" aria-label="Preview animation">
            {(["idle", "walk", "run", "jump"] as const).map((motion) => (
              <button
                key={motion}
                disabled={!gender}
                aria-pressed={animation === motion}
                className={animation === motion ? "active" : ""}
                onClick={() => setAnimation(motion)}
              >
                {motion.charAt(0).toUpperCase() + motion.slice(1)}
              </button>
            ))}
          </div>
          <span className="preview-divider" aria-hidden="true" />
          <div className="preview-rotation">
            <button
              aria-label="Rotate character left"
              onClick={() => setRotation((v) => v - Math.PI / 4)}
            >
              <ArrowLeft size={14} />
            </button>
            <button
              aria-label="Rotate character right"
              onClick={() => setRotation((v) => v + Math.PI / 4)}
            >
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
        <div className="stage-bottom">
          <Footprints size={16} />
          <span>Walk. Wander. Find your Kerala.</span>
          <span>10.524° N, 76.214° E</span>
        </div>
        <div className="stage-ring ring-one" />
        <div className="stage-ring ring-two" />
      </section>
    </main>
  );
}
