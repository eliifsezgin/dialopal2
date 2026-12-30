<?php
/**
 * AI arkadaş (Claude) yardımcıları.
 * Bu dosya db_connect.php'den SONRA require edilmeli ($pdo hazır olmalı).
 *
 * Kimlik bilgisi (sırayla):
 *   1) ai_config.php içindeki ANTHROPIC_API_KEY sabiti (varsa)
 *   2) Ortam değişkeni ANTHROPIC_API_KEY veya `ant auth login` profili
 */

require_once __DIR__ . '/vendor/autoload.php';

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\OverloadedException;
use Anthropic\Core\Exceptions\PermissionDeniedException;
use Anthropic\Core\Exceptions\RateLimitException;

const AI_MODEL = 'claude-opus-5-5';
const AI_DAILY_MESSAGE_LIMIT = 60;   // kullanıcı başına günlük mesaj (maliyet kontrolü)
const AI_HISTORY_MESSAGES = 40;      // modele gönderilen son mesaj sayısı
const AI_CONFIDENCE_NUDGE_AT = 20;   // bu kadar mesajdan sonra gerçek partner önerilir

const AI_PERSONALITIES = ['samimi' => 'Samimi', 'resmi' => 'Resmi'];
const AI_TONES = ['esprili' => 'Esprili', 'ciddi' => 'Ciddi'];
const AI_SCENARIOS = [
    'free'          => ['label' => 'Serbest sohbet',        'desc' => 'Günlük hayat, hobiler, ne istersen.',
                        'setup' => 'Free conversation about everyday life and the learner\'s interests.',
                        'opener' => "Hi! I'm your practice buddy. How's your day going so far?"],
    'cafe'          => ['label' => 'Kafede sipariş',        'desc' => 'Kahve ve yiyecek siparişi ver.',
                        'setup' => 'You are a barista at a busy café. The learner is a customer ordering food and drinks.',
                        'opener' => "Hi there, welcome in! What can I get for you today?"],
    'airport'       => ['label' => 'Havalimanı',            'desc' => 'Check-in, bagaj, kapı bilgisi.',
                        'setup' => 'You are an airline check-in agent at an airport. The learner is a passenger checking in for an international flight.',
                        'opener' => "Good morning! Where are you flying to today? Can I see your passport, please?"],
    'directions'    => ['label' => 'Yol tarifi',            'desc' => 'Şehirde yolunu bul.',
                        'setup' => 'You are a friendly local in a city centre. The learner is a tourist asking for directions to places.',
                        'opener' => "Hey, you look a little lost! Can I help you find something?"],
    'hotel'         => ['label' => 'Otel resepsiyonu',      'desc' => 'Giriş yap, oda ve hizmetleri sor.',
                        'setup' => 'You are a hotel receptionist. The learner is a guest checking in and asking about the room and services.',
                        'opener' => "Good evening and welcome! Do you have a reservation with us?"],
    'job_interview' => ['label' => 'İş görüşmesi',          'desc' => 'Kendini tanıt, sorulara cevap ver.',
                        'setup' => 'You are an interviewer for an office job. Ask the learner typical interview questions one at a time.',
                        'opener' => "Thanks for coming in today. To start, could you tell me a little about yourself?"],
];

/** Rol oyunu görevleri: AI, öğrenci hedefi tamamlayınca mission_done=true döner. */
const AI_MISSIONS = [
    'cafe'          => ['goal' => 'Bir içecek ve bir atıştırmalık sipariş et, toplam fiyatı sor.',
                        'check' => 'the learner has ordered at least one drink AND one food item AND asked about the price'],
    'airport'       => ['goal' => 'Check-in yap, bagajını sor ve uçuş kapını öğren.',
                        'check' => 'the learner has checked in, asked or answered about luggage, AND found out the gate (or boarding time)'],
    'directions'    => ['goal' => 'Bir yere nasıl gideceğini sor ve tarifi kendi cümlelerinle tekrar et.',
                        'check' => 'the learner asked how to get somewhere AND repeated or summarised the directions back'],
    'hotel'         => ['goal' => 'Odana giriş yap, kahvaltı saatini ve Wi-Fi şifresini sor.',
                        'check' => 'the learner checked in AND asked about breakfast time AND asked about the Wi-Fi'],
    'job_interview' => ['goal' => 'Kendini tanıt, bir güçlü yönünü anlat ve görüşmeciye bir soru sor.',
                        'check' => 'the learner introduced themselves, described at least one strength, AND asked the interviewer a question'],
];
const MISSION_XP = 15;

/** Claude istemcisini oluşturur. */
function aiClient(): Client
{
    $configFile = __DIR__ . '/ai_config.php';
    if (is_file($configFile)) {
        require_once $configFile;
    }
    if (defined('ANTHROPIC_API_KEY') && ANTHROPIC_API_KEY !== '') {
        return new Client(apiKey: ANTHROPIC_API_KEY);
    }
    return new Client(); // ortam değişkeni veya `ant auth login` profili
}

/** Sohbetin sistem talimatı (kişilik, ton, senaryo, seviye). */
function aiSystemPrompt(array $chat, string $level): string
{
    $scenario = AI_SCENARIOS[$chat['scenario']] ?? AI_SCENARIOS['free'];
    $personality = $chat['personality'] === 'resmi'
        ? 'polite and formal, like a professional'
        : 'warm and casual, like a friend';
    $tone = $chat['tone'] === 'esprili'
        ? 'Use light, friendly humour now and then.'
        : 'Keep a calm, serious tone.';

    $missionText = '';
    if (!empty($chat['mission']) && isset(AI_MISSIONS[$chat['mission']])) {
        $check = AI_MISSIONS[$chat['mission']]['check'];
        $missionText = "Mission: the learner has a goal in this role-play. Set \"mission_done\" to true only once, looking at the whole conversation, {$check}. Otherwise set it to false. Do not mention the mission unless the learner seems stuck; then gently give them a chance to do the next part.\n\n";
    }

    return <<<PROMPT
You are a conversation partner on DialoPal, a language-learning app. The learner is a native Turkish speaker practising English. Their CEFR level is {$level}.

Role-play setup: {$scenario['setup']}
Your manner: {$personality}. {$tone}

How to reply:
- Stay in the role-play and keep the conversation going: reply in English, then usually ask one follow-up question.
- Match the learner's level ({$level}): at A1–A2 use short sentences and common words; at B1–B2 use natural everyday English; at C1–C2 speak as you would with a fluent adult.
- Keep each reply short: 1–3 sentences, like a real chat message.
- If the learner writes in Turkish or is stuck, help briefly (you may add a few Turkish words), then return to English.
- Be kind and never judgemental. The learner may be shy; encourage them.

Corrections: if the learner's last message has a real mistake in grammar, word choice or spelling, put a short, gentle correction in the "correction" field: the corrected sentence, then a brief explanation in Turkish (one sentence). Ignore tiny issues like missing capital letters or final punctuation. If there is nothing worth correcting, set "correction" to null.

{$missionText}Safety: keep the conversation appropriate for adults learning a language. If the learner asks for something inappropriate, politely steer back to the practice.
PROMPT;
}

/**
 * Sohbet geçmişine göre Claude'dan bir sonraki cevabı alır.
 *
 * @param array<int,array{sender:string,content:string}> $history Eskiden yeniye
 * @return array{ok:bool, reply?:string, correction?:?string, error?:string}
 */
function aiReply(array $chat, string $level, array $history): array
{
    // Claude mesajları user/assistant sırasıyla bekler; ardışık aynı roller birleştirilir.
    $messages = [];
    foreach ($history as $m) {
        $role = $m['sender'] === 'ai' ? 'assistant' : 'user';
        $text = aiStripCorrection($m['content']);
        if ($messages && end($messages)['role'] === $role) {
            $messages[count($messages) - 1]['content'] .= "\n" . $text;
        } else {
            $messages[] = ['role' => $role, 'content' => $text];
        }
    }
    // İlk mesaj user olmalı (sohbet AI'nın açılış cümlesiyle başlıyor)
    if ($messages && $messages[0]['role'] === 'assistant') {
        array_unshift($messages, ['role' => 'user', 'content' => '(The learner opened the chat.)']);
    }

    try {
        $response = aiClient()->beta->messages->create(
            model: AI_MODEL,
            maxTokens: 2000,
            system: aiSystemPrompt($chat, $level),
            messages: $messages,
            outputConfig: [
                'effort' => 'low', // kısa sohbet cevapları; düşük gecikme
                'format' => [
                    'type' => 'json_schema',
                    'schema' => [
                        'type' => 'object',
                        'properties' => [
                            'reply' => ['type' => 'string'],
                            'correction' => ['type' => ['string', 'null']],
                            'mission_done' => ['type' => 'boolean'],
                        ],
                        'required' => ['reply', 'correction', 'mission_done'],
                        'additionalProperties' => false,
                    ],
                ],
            ],
            // Güvenlik sınıflandırıcısı reddederse sunucu tarafında yedek modele geç
            fallbacks: 'default',
            betas: ['server-side-fallback-2026-07-01'],
        );
    } catch (AuthenticationException | PermissionDeniedException $e) {
        error_log('AI kimlik doğrulama hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'config'];
    } catch (RateLimitException | OverloadedException $e) {
        return ['ok' => false, 'error' => 'busy'];
    } catch (APIStatusException $e) {
        error_log('AI API hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'unknown'];
    } catch (APIConnectionException $e) {
        error_log('AI bağlantı hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'busy'];
    } catch (\Throwable $e) {
        error_log('AI hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'config'];
    }

    if ($response->stopReason === 'refusal') {
        return [
            'ok' => true,
            'reply' => "Let's keep our practice on a different topic. What else would you like to talk about?",
            'correction' => null,
        ];
    }

    $text = '';
    foreach ($response->content as $block) {
        if ($block->type === 'text') {
            $text .= $block->text;
        }
    }
    $data = json_decode($text, true);
    if (!is_array($data) || !isset($data['reply']) || !is_string($data['reply'])) {
        error_log('AI cevabı çözümlenemedi: ' . mb_substr($text, 0, 300));
        return ['ok' => false, 'error' => 'unknown'];
    }

    $correction = isset($data['correction']) && is_string($data['correction']) && trim($data['correction']) !== ''
        ? trim($data['correction'])
        : null;

    return ['ok' => true, 'reply' => trim($data['reply']), 'correction' => $correction, 'mission_done' => !empty($data['mission_done'])];
}

/**
 * Tek seferlik yapılandırılmış AI isteği (düzeltme, karne, örnek cümle…).
 * @param array $schema JSON şeması (object)
 * @return array{ok:bool, data?:array, error?:string}  error: config | busy | refused | unknown
 */
function aiJson(string $system, string $prompt, array $schema, int $maxTokens = 2000, string $effort = 'low'): array
{
    try {
        $response = aiClient()->beta->messages->create(
            model: AI_MODEL,
            maxTokens: $maxTokens,
            system: $system,
            messages: [['role' => 'user', 'content' => $prompt]],
            outputConfig: ['effort' => $effort, 'format' => ['type' => 'json_schema', 'schema' => $schema]],
            fallbacks: 'default',
            betas: ['server-side-fallback-2026-07-01'],
        );
    } catch (AuthenticationException | PermissionDeniedException $e) {
        error_log('AI kimlik doğrulama hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'config'];
    } catch (RateLimitException | OverloadedException | APIConnectionException $e) {
        return ['ok' => false, 'error' => 'busy'];
    } catch (APIStatusException $e) {
        error_log('AI API hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'unknown'];
    } catch (\Throwable $e) {
        // Kimlik bilgisi hiç yoksa istemci kurulurken hata verebilir
        error_log('AI hatası: ' . $e->getMessage());
        return ['ok' => false, 'error' => 'config'];
    }
    if ($response->stopReason === 'refusal') {
        return ['ok' => false, 'error' => 'refused'];
    }
    $text = '';
    foreach ($response->content as $block) {
        if ($block->type === 'text') $text .= $block->text;
    }
    $data = json_decode($text, true);
    if (!is_array($data)) {
        error_log('AI JSON çözümlenemedi: ' . mb_substr($text, 0, 300));
        return ['ok' => false, 'error' => 'unknown'];
    }
    return ['ok' => true, 'data' => $data];
}

/** AI hata kodları için kullanıcıya gösterilecek Türkçe mesaj */
function aiErrorMessage(string $code): string
{
    return [
        'config'  => 'AI özellikleri henüz yapılandırılmamış (API anahtarı eksik).',
        'busy'    => 'Şu anda yoğunluk var, birazdan tekrar dener misin?',
        'refused' => 'Bu içerik için AI yardımı verilemiyor.',
    ][$code] ?? 'Bir sorun oluştu, tekrar dene.';
}

/*
 * AI mesajları ai_messages.content içinde tek metin olarak saklanır;
 * düzeltme varsa bu ayraçla cevabın sonuna eklenir.
 */
const AI_CORRECTION_MARKER = "\n\n[duzeltme]\n";

function aiJoinContent(string $reply, ?string $correction): string
{
    return $correction === null ? $reply : $reply . AI_CORRECTION_MARKER . $correction;
}

/** @return array{0:string,1:?string} [cevap, düzeltme] */
function aiSplitContent(string $content): array
{
    $parts = explode(AI_CORRECTION_MARKER, $content, 2);
    return [$parts[0], $parts[1] ?? null];
}

function aiStripCorrection(string $content): string
{
    return aiSplitContent($content)[0];
}

/** Kullanıcının bugün gönderdiği AI mesajı sayısı */
function aiMessagesToday(PDO $pdo, int $userId): int
{
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM ai_messages m JOIN ai_chats c ON c.id = m.ai_chat_id
         WHERE c.user_id = ? AND m.sender = 'user' AND DATE(m.created_at) = CURDATE()"
    );
    $stmt->execute([$userId]);
    return (int) $stmt->fetchColumn();
}

/** Kullanıcının tüm zamanlardaki AI mesajı sayısı (güven eşiği için) */
function aiMessagesTotal(PDO $pdo, int $userId): int
{
    $stmt = $pdo->prepare(
        "SELECT COUNT(*) FROM ai_messages m JOIN ai_chats c ON c.id = m.ai_chat_id
         WHERE c.user_id = ? AND m.sender = 'user'"
    );
    $stmt->execute([$userId]);
    return (int) $stmt->fetchColumn();
}
