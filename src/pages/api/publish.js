export const prerender = false;
import fs from 'node:fs/promises';
import path from 'node:path';

export const POST = async ({ request, cookies }) => {
    if (!cookies.has('admin_session')) {
        return new Response(JSON.stringify({ success: false, message: "Non autorisé" }), { status: 401 });
    }

    // Récupération et nettoyage de l'auteur depuis le cookie (pour les NOUVEAUX articles)
    let activeAdmin = 'La Rédaction';
    const sessionCookie = cookies.get('admin_session')?.value;
    
    if (sessionCookie) {
        try {
            const parsed = JSON.parse(sessionCookie);
            activeAdmin = parsed.author || parsed.username || sessionCookie;
        } catch (e) {
            activeAdmin = sessionCookie;
        }
    }

    try {
        const formData = await request.formData();
        const title = formData.get('title') || 'Sans titre';
        const content = formData.get('content') || '';
        const isCampaign = formData.get('isCampaign') === 'true'; 
        const originalFileName = formData.get('originalFileName');
        
        const categories = formData.getAll('categories');
        let categoriesYaml = '';
        if (categories.length > 0) {
            const formattedCats = categories.map(cat => `  - "${cat}"`).join('\n');
            categoriesYaml = `\ncategories:\n${formattedCats}`;
        }

        const blogDir = path.join(process.cwd(), 'src', 'content', 'blog');
        await fs.mkdir(blogDir, { recursive: true });

        if (isCampaign) {
            const files = await fs.readdir(blogDir);
            for (const file of files) {
                if (file.endsWith('.md') || file.endsWith('.mdx')) {
                    const filePath = path.join(blogDir, file);
                    let fileContent = await fs.readFile(filePath, 'utf-8');
                    if (fileContent.includes('isCampaign: true')) {
                        fileContent = fileContent.replace(/isCampaign:\s*true/g, 'isCampaign: false');
                        await fs.writeFile(filePath, fileContent, 'utf-8');
                    }
                }
            }
        }

        let heroImagePath = formData.get('oldHeroImage') || '';
        const heroImageFile = formData.get('heroImage');
        
        if (heroImageFile && heroImageFile.size > 0) {
            const uploadDir = path.join(process.cwd(), 'public', 'uploads');
            await fs.mkdir(uploadDir, { recursive: true });
            const fileName = `${Date.now()}-${heroImageFile.name.replace(/[^a-zA-Z0-9.\-]/g, '_')}`;
            const filePath = path.join(uploadDir, fileName);
            const buffer = Buffer.from(await heroImageFile.arrayBuffer());
            await fs.writeFile(filePath, buffer);
            heroImagePath = `/uploads/${fileName}`;
        }

        let dateObj = new Date();
        let fileName = originalFileName;
        let fileAuthor = activeAdmin; // Par défaut pour un nouvel article

        if (!fileName) {
            const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
            const dateStr = dateObj.toISOString().split('T')[0];
            fileName = `${dateStr}-${slug}.md`;
        } else {
            const filePath = path.join(blogDir, fileName);
            try {
                const existingContent = await fs.readFile(filePath, 'utf-8');
                
                const dateMatch = existingContent.match(/date:\s*([^\n\r]+)/);
                if (dateMatch) {
                    const parsedDate = new Date(dateMatch[1].trim().replace(/['"]/g, ''));
                    if (!isNaN(parsedDate.getTime())) dateObj = parsedDate;
                }

                // RÉCUPÉRATION ROBUSTE DE L'AUTEUR D'ORIGINE (avec ou sans guillemets)
                const authorMatch = existingContent.match(/^author:\s*(?:"([^"]*)"|'([^']*)'|([^\r\n]*))/im);
                if (authorMatch) {
                    const extractedAuthor = (authorMatch[1] || authorMatch[2] || authorMatch[3] || '').trim();
                    if (extractedAuthor) {
                        fileAuthor = extractedAuthor;
                    }
                }

                // SAUVETAGE DE L'IMAGE : Si on modifie sans envoyer de nouvelle image, on garde l'ancienne du fichier
                const imageMatch = existingContent.match(/heroImage:\s*"([^"]+)"/);
                if (imageMatch && imageMatch[1] && !heroImagePath) {
                    heroImagePath = imageMatch[1];
                }
            } catch(e) {}
        }

        const markdownContent = `---
title: "${title.replace(/"/g, '\\"')}"
description: ""
date: ${dateObj.toISOString()}
heroImage: "${heroImagePath}"
isCampaign: ${isCampaign}
author: "${fileAuthor.replace(/"/g, '\\"')}"${categoriesYaml}
---

${content}
`;

        const finalPath = path.join(blogDir, fileName);
        await fs.writeFile(finalPath, markdownContent, 'utf-8');

        return new Response(JSON.stringify({ success: true }), { status: 200 });

    } catch (error) {
        console.error("Erreur publish :", error);
        return new Response(JSON.stringify({ success: false, message: error.message }), { status: 500 });
    }
}