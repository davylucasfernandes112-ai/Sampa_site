const { Client, GatewayIntentBits, EmbedBuilder, AuditLogEvent } = require('discord.js');
const express = require('express');
const mongoose = require('mongoose');
const app = express();

// 1. CONFIGURAÇÃO DO BOT (Intents necessárias para ver membros e banidos)
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildModeration
    ]
});

// 2. CONEXÃO COM O MONGODB
const mongoURI = 'mongodb+srv://Botuser:hbassistente112@cluster-sampa.dpfvcy9.mongodb.net/?appName=Cluster-sampa';

mongoose.connect(mongoURI)
    .then(() => console.log("🍃 [DATABASE] Conectado ao MongoDB do Cluster-Sampa!"))
    .catch(err => console.error("❌ [DATABASE] Erro ao conectar ao MongoDB:", err));

// 3. MODELO DE DADOS (RASTROS)
const Rastro = mongoose.model('Rastro_HB', new mongoose.Schema({
    userId: String,
    username: String,
    userIP: String,
    lastSeen: { type: Date, default: Date.now }
}));

// 4. ROTA DO SITE (CAPTURA DE IP)
app.get('/verificar', async (req, res) => {
    const { id: userId, tag: userTag } = req.query;
    const guildId = '1459275990520664115'; // ID da HB City
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    if (!userId) return res.status(400).send("ID do usuário ausente.");

    try {
        // Busca contas que já usaram esse IP
        const contasRelacionadas = await Rastro.find({ userIP: ip });

        // Atualiza/Cria o rastro atual
        await Rastro.findOneAndUpdate(
            { userId },
            { userIP: ip, username: userTag, lastSeen: Date.now() },
            { upsert: true }
        );

        const guild = client.guilds.cache.get(guildId);
        const canalLogs = guild?.channels.cache.get('1460032825620172922');

        if (canalLogs) {
            let listaRelacionados = "";
            for (const conta of contasRelacionadas) {
                if (conta.userId === userId) continue;

                const isBanido = await guild.bans.fetch(conta.userId).catch(() => null);
                const noServer = guild.members.cache.has(conta.userId);
                
                let status = isBanido ? "🔴 BANIDO" : (noServer ? "🟢 No Servidor" : "⚪ Saiu do Server");
                listaRelacionados += `• <@${conta.userId}> | Status: **${status}**\n`;
            }

            const embedAlerta = new EmbedBuilder()
                .setTitle('🔍 Rastreamento de Conexão (HB City)')
                .setColor(listaRelacionados ? '#FF0000' : '#00FF00')
                .setThumbnail(`https://cdn.discordapp.com/avatars/${userId}/${userId}.png`)
                .addFields(
                    { name: '👤 Usuário', value: `<@${userId}> (\`${userTag}\`)`, inline: false },
                    { name: '🌐 Endereço IP', value: `\`${ip}\``, inline: true },
                    { name: '👥 Alts/Contas no mesmo IP', value: listaRelacionados || '✅ Nenhuma outra conta detectada.' }
                )
                .setFooter({ text: 'Vigilância HB Assistent' })
                .setTimestamp();

            await canalLogs.send({ embeds: [embedAlerta] });
        }

        res.send(`
            <body style="background: #2b2d31; color: white; font-family: sans-serif; text-align: center; padding-top: 50px;">
                <h1>✅ Verificação Concluída</h1>
                <p>Obrigado, <b>${userTag}</b>. Sua conexão foi validada.</p>
            </body>
        `);

    } catch (error) {
        console.error("Erro na verificação:", error);
        res.status(500).send("Erro interno.");
    }
});

// 5. INICIALIZAÇÃO
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🌐 Servidor rodando na porta ${PORT}`));

client.on('ready', () => {
    console.log(`🤖 [BOT] Logado como ${client.user.tag}!`);
});

// COLOQUE SEU TOKEN ABAIXO
client.login('MTQ2OTkyMzI5MjA4ODYzMTM0OQ.Gc87wz.V3YdGuZmTtDqUjMh8MM6xsWPEGdIjyIr6WyCKc');
