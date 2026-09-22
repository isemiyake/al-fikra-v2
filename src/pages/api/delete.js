export const prerender = false;
import fs from 'node:fs/promises';
import path from 'node:path';

export const POST = async ({ request, cookies }) => {
    // 1. On vérifie que la personne est bien connectée
    if (!cookies.has('admin_session')) {
        return new Response(JSON.stringify({ success: false, message: "Non autorisé" }), { status: 401 });
    }

    try {
        const data = await request.json();
        const { fileName } = data;

        if (!fileName) {
            return new Response(JSON.stringify({ success: false, message: "Nom de fichier manquant" }), { status: 400 });
        }

        // Sécurité pour éviter qu'on essaie de supprimer autre chose que des .md
        if (!fileName.endsWith('.md') && !fileName.endsWith('.mdx')) {
            return new Response(JSON.stringify({ success: false, message: "Format de fichier invalide" }), { status: 400 });
        }

        // 2. On cible précisément le fichier dans le dossier des articles
        const filePath = path.join(process.cwd(), 'src', 'content', 'blog', fileName);

        // 3. On supprime physiquement le fichier du projet
        await fs.unlink(filePath);

        return new Response(JSON.stringify({ success: true }), { status: 200 });

    } catch (error) {
        console.error("Erreur lors de la suppression :", error);
        return new Response(JSON.stringify({ success: false, message: error.message }), { status: 500 });
    }
}