export function isSubscriptionQuestion(message) {
    const regex = /(\bpourquoi\b.*\b(s'abonner|s'abonne|subscribe|sub|abonnement)\b|\b(avantages?|bénéfices?)\b.*\b(s'abonnement|sub)\b)/i;
    return regex.test(message);
}

export function handleSubscriptionCommand() {
    return "💜 Abonne-toi pour :\n✨ Emojis exclusifs\n📺 Moins de publicités\n❤️ Soutenir la chaîne\n\nC'est seulement 4.99€ et tu peux aussi offrir un abo à quelqu'un d'autre !";
}