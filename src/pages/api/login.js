export const prerender = false;

export const POST = async ({ request, cookies }) => {
    try {
        const data = await request.json();
        const { username, password } = data;
        
        let authenticatedUser = null;

        // On vérifie dynamiquement tous les utilisateurs configurés dans le .env
        // (Ici on gère jusqu'à 5 utilisateurs, tu peux adapter si besoin)
        for (let i = 1; i <= 5; i++) {
            const envUser = import.meta.env[`ADMIN_USER_${i}`];
            const envPass = import.meta.env[`ADMIN_PASS_${i}`];

            if (envUser && envPass && username === envUser && password === envPass) {
                authenticatedUser = envUser; // C'est lui l'auteur !
                break;
            }
        }

        // Si on a trouvé un compte valide
        if (authenticatedUser) {
            const sessionData = JSON.stringify({ authenticated: true, author: authenticatedUser });
            
            cookies.set('admin_session', sessionData, { path: '/', httpOnly: true });
            return new Response(JSON.stringify({ success: true, user: authenticatedUser }), { status: 200 });
        }
        
        return new Response(JSON.stringify({ success: false }), { status: 401 });
    } catch (error) {
        return new Response(JSON.stringify({ success: false }), { status: 400 });
    }
}