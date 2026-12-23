/* Script de la page mentions.html (« Mentions légales »), à part pour que la page refuse tout code écrit dans le HTML (Content-Security-Policy). */
// À remplir pour publier à son nom : le directeur de la publication et une adresse de contact créée exprès (pas une adresse personnelle).
// Tant que NOM est vide, la page dit seulement que l'éditeur est un particulier.
const NOM = '', CONTACT = '';
if (NOM) document.getElementById('editeur').textContent = "Ce site est édité par " + NOM + ", directeur de la publication, à titre personnel et non professionnel. Il ne rapporte pas d'argent.";
if (CONTACT) { const p = document.getElementById('contact'), a = document.createElement('a'); a.href = 'mailto:' + CONTACT; a.textContent = CONTACT; p.append("Signaler une erreur ou demander un droit de réponse : ", a, "."); p.hidden = false; }
