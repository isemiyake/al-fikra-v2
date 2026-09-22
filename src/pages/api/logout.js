export const prerender = false;

export const GET = ({ cookies, redirect }) => {
    // 1. Le serveur détruit le Cookie d'accès
    cookies.delete('admin_session', { path: '/' });
    
    // 2. Il redirige instantanément vers l'écran de connexion
    return redirect('/connexion');
};