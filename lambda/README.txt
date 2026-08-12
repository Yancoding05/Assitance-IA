Variables d'environnement AWS Lambda a configurer:

OPENROUTER_API_KEY=votre_nouvelle_cle_openrouter
OPENROUTER_MODEL=google/gemma-4-26b-a4b-it:free

Ensuite, creer une Function URL autorisant POST et copier cette URL dans
LAMBDA_URL du main-microservice.

IMPORTANT: ne jamais mettre la cle OpenRouter directement dans index.mjs.
