export const prerender = false;
import fs from 'node:fs/promises';
import path from 'node:path';

export const GET = async ({ cookies }) => {
    if (!cookies.has('admin_session')) {
        return new Response(JSON.stringify({ success: false, message: "Non autorisé" }), { status: 401 });
    }

    try {
        const blogDir = path.join(process.cwd(), 'src', 'content', 'blog');
        const files = await fs.readdir(blogDir);
        
        const articles = [];

        for (const file of files) {
            if (file.endsWith('.md') || file.endsWith('.mdx')) {
                const filePath = path.join(blogDir, file);
                const content = await fs.readFile(filePath, 'utf-8');
                
                // 1. Extraction du titre
                const titleMatch = content.match(/title:\s*"([^"]+)"/);
                const title = titleMatch ? titleMatch[1] : file;

                // 2. Extraction de la date (Frontmatter ou nom de fichier ex: 2016-06-19)
                let articleDate = new Date(0);
                const dateMatch = content.match(/date:\s*([^\n\r]+)/);
                
                if (dateMatch) {
                    const parsed = new Date(dateMatch[1].trim().replace(/['"]/g, ''));
                    if (!isNaN(parsed.getTime())) {
                        articleDate = parsed;
                    }
                }
                
                // Fallback : si la date du frontmatter est invalide, on essaie de la deviner via le nom du fichier (ex: 2016-06-19)
                if (articleDate.getTime() === 0) {
                    const nameDateMatch = file.match(/^(\d{4})-(\d{2})-(\d{2})/);
                    if (nameDateMatch) {
                        articleDate = new Date(`${nameDateMatch[1]}-${nameDateMatch[2]}-${nameDateMatch[3]}`);
                    }
                }

                articles.push({
                    fileName: file,
                    title: title,
                    date: articleDate
                });
            }
        }

        // Tri du plus récent au plus ancien (Décroissant / Desc)
        articles.sort((a, b) => b.date - a.date);

        return new Response(JSON.stringify({ success: true, articles }), { status: 200 });
    } catch (error) {
        return new Response(JSON.stringify({ success: false, message: error.message }), { status: 500 });
    }
}