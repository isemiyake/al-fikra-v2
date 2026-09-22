export const prerender = false;
import fs from 'node:fs/promises';
import path from 'node:path';

export const GET = async ({ request, cookies }) => {
    if (!cookies.has('admin_session')) {
        return new Response(JSON.stringify({ success: false, message: "Non autorisé" }), { status: 401 });
    }

    try {
        const url = new URL(request.url);
        const fileName = url.searchParams.get('file');

        if (!fileName) return new Response(JSON.stringify({ success: false, message: "Fichier non spécifié" }), { status: 400 });

        const filePath = path.join(process.cwd(), 'src', 'content', 'blog', fileName);
        let fileContent = await fs.readFile(filePath, 'utf-8');

        // Nettoyage des caractères invisibles potentiels
        fileContent = fileContent.replace(/^\uFEFF/, '');

        let frontmatter = '';
        let markdownBody = '';

        // Découpage ultra-robuste
        const match = fileContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
        if (match) {
            frontmatter = match[1];
            markdownBody = match[2];
        } else {
            const parts = fileContent.split('---');
            if (parts.length >= 3) {
                frontmatter = parts[1];
                markdownBody = parts.slice(2).join('---');
            }
        }

        const extractValue = (key) => {
            const regex = new RegExp(`^${key}:\\s*(?:"([^"]*)"|'([^']*)'|([^\\r\\n]*))`, 'im');
            const m = frontmatter.match(regex);
            if (m) {
                return (m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : ''))).trim();
            }
            return '';
        };

        let title = extractValue('title') || fileName.replace(/\.[^/.]+$/, "").replace(/-/g, ' ');
        let heroImage = extractValue('heroImage') || extractValue('image'); 
        let isCampaign = extractValue('isCampaign').toLowerCase() === 'true';

        // Extraction propre et directe de toutes les lignes du frontmatter
        const categories = [];
        let capturingCategories = false;
        
        const lines = frontmatter.split(/\r?\n/);
        for (const line of lines) {
            // Si on détecte le début d'une clé de catégorie
            if (/^(categories|category):/i.test(line)) {
                capturingCategories = true;
                // Si la valeur est sur la même ligne (ex: categories: politique)
                const inlineVal = line.replace(/^(categories|category):\s*/i, '').replace(/[\[\]"']/g, '').trim();
                if (inlineVal && !inlineVal.startsWith('-')) {
                    inlineVal.split(',').forEach(c => {
                        const t = c.trim().toLowerCase();
                        if (t) categories.push(t);
                    });
                }
                continue;
            }

            // Si on est en train de capturer une liste à puces sous catégories
            if (capturingCategories) {
                // Si la ligne commence par une autre clé (ex: author:, title:), on arrête
                if (/^[a-zA-Z_-]+:\s*/.test(line)) {
                    capturingCategories = false;
                    continue;
                }
                // Extraction de l'élément de liste (tiret + texte)
                const listItemMatch = line.match(/^\s*-\s*(?:"([^"]+)"|'([^']+)'|([^#\r\n]+))/);
                if (listItemMatch) {
                    const val = (listItemMatch[1] || listItemMatch[2] || listItemMatch[3] || '').trim().toLowerCase();
                    if (val) categories.push(val);
                }
            }
        }

        return new Response(JSON.stringify({
            success: true,
            fileName,
            title,
            content: markdownBody.trim(),
            heroImage,
            isCampaign,
            categories
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });

    } catch (error) {
        console.error("Erreur get-article :", error);
        return new Response(JSON.stringify({ success: false, message: error.message }), { status: 500 });
    }
}