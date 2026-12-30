import { RULES } from "@/lib/rules";

/** Username and password inputs. `isNew` adds the rules for a new account. */
export function CredentialFields({ isNew, own = true }: { isNew: boolean; own?: boolean }) {
  return (
    <>
      <label className="field">
        Username
        <input
          name="username"
          required
          autoComplete={own ? "username" : "off"}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={RULES.usernameMax}
          {...(isNew && {
            minLength: RULES.usernameMin,
            pattern: RULES.usernamePattern,
            title: "Letters, numbers, dots, dashes and underscores",
          })}
        />
      </label>
      <label className="field">
        Password
        <input
          name="password"
          type={own ? "password" : "text"}
          required
          autoComplete={!own ? "off" : isNew ? "new-password" : "current-password"}
          minLength={isNew ? RULES.passwordMin : undefined}
          maxLength={RULES.passwordMax}
        />
        {isNew && <small>At least {RULES.passwordMin} characters</small>}
      </label>
    </>
  );
}
