/** Traduit les erreurs de connexion / inscription en messages lisibles. */
export function authErrorMessage(raw: string | null | undefined): string {
  const message = (raw ?? "").toLowerCase();
  if (message.includes("invalid login credentials")) return "E-mail ou mot de passe incorrect.";
  if (message.includes("email not confirmed"))
    return "Confirme d'abord ton adresse grâce au lien reçu par e-mail.";
  if (message.includes("already registered") || message.includes("already been registered"))
    return "Un compte existe déjà avec cet e-mail.";
  if (message.includes("password") && (message.includes("at least") || message.includes("weak")))
    return "Mot de passe trop faible : choisis-en un plus long ou moins courant.";
  if (message.includes("rate limit") || message.includes("too many"))
    return "Trop de tentatives. Réessaie dans quelques minutes.";
  if (message.includes("valid email") || message.includes("invalid email"))
    return "Cette adresse e-mail n'est pas valide.";
  return "Une erreur est survenue. Réessaie dans un instant.";
}
