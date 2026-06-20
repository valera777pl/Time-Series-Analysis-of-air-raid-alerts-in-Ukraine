'use client';

import { useState, useEffect, useRef } from 'react';

const PRESETS = [
  { label: '🔮 Прогноз для Києва', text: 'Зроби прогноз повітряних тривог для Києва (м. Київ) на основі історичних даних.' },
  { label: '⚔️ Найдовші тривоги', text: 'Який регіон України піддавався найдовшим тривогам в середньому і яка їх тривалість?' },
  { label: '📊 Небезпечні години', text: 'Які години доби є статистично найбільш небезпечними (коли найчастіше починаються тривоги)?' },
  { label: '🛡️ Безпечний час', text: 'Коли в Україні найменша ймовірність початку повітряних тривог (які дні тижня та години)?' },
];

export default function AIChatTab({ meta }) {
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('user_groq_api_key') || '';
    }
    return '';
  });
  
  const [messages, setMessages] = useState(() => [
    {
      role: 'assistant',
      content: `Привіт! Я твій **ІІ-аналітик повітряних тривог**. 🇺🇦
Я маю доступ до бази даних з **129,767 тривог** в Україні за період з 2022 по 2026 роки.

Я можу:
- Розрахувати статистичну ймовірність тривог у конкретній області на певні години.
- Порівняти інтенсивність тривог між регіонами.
- Показати пікові дні тижня та години загрози.
- Зробити прогноз на основі історичних тенденцій.

Запитай мене щось або скористайся кнопками швидкого вибору знизу! 🛡️`,
    },
  ]);
  
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState('checking'); // 'checking' | 'set' | 'missing'
  
  const messagesEndRef = useRef(null);

  const checkApiKeyStatus = (savedKey) => {
    // We can infer if key is missing or set.
    // If there is a local key, it's 'set'.
    // If not, we will assume it might be on the server.
    setTimeout(() => {
      if (savedKey) {
        setApiKeyStatus('set');
      } else {
        // Test the endpoint with empty message just to see if server has it
        fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [] }),
        }).then(res => {
          if (res.status === 400) {
            return res.json().then(data => {
              if (data.error === 'API_KEY_MISSING') {
                setApiKeyStatus('missing');
                setShowKeyPanel(true);
              } else {
                setApiKeyStatus('set'); // Key is set on server (since error is just validation of empty message)
              }
            });
          } else {
            setApiKeyStatus('set');
          }
        }).catch(() => {
          setApiKeyStatus('missing');
        });
      }
    }, 0);
  };

  // Load custom key from local storage on mount and check status
  useEffect(() => {
    const savedKey = typeof window !== 'undefined' ? (localStorage.getItem('user_groq_api_key') || '') : '';
    checkApiKeyStatus(savedKey);
  }, []);

  // Scroll to bottom when messages list changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const saveCustomApiKey = (key) => {
    const cleanKey = key.trim();
    setApiKey(cleanKey);
    if (cleanKey) {
      localStorage.setItem('user_groq_api_key', cleanKey);
      setApiKeyStatus('set');
      setShowKeyPanel(false);
    } else {
      localStorage.removeItem('user_groq_api_key');
      checkApiKeyStatus('');
    }
  };

  const handleSend = async (textToSend) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    if (textToSend) {
      // Clear input if preset clicked
    } else {
      setInput('');
    }

    // Append user message
    const userMsg = { role: 'user', content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setLoading(true);

    // Append blank assistant message to stream into
    const assistantMsg = { role: 'assistant', content: '' };
    setMessages([...updatedMessages, assistantMsg]);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.error === 'API_KEY_MISSING') {
          setApiKeyStatus('missing');
          setShowKeyPanel(true);
          setMessages(prev => [
            ...prev.slice(0, -1),
            {
              role: 'assistant',
              content: '❌ **Помилка**: Відсутній API-ключ. Будь ласка, вкажіть ваш Groq API ключ у налаштуваннях зверху, щоб продовжити діалог.',
            },
          ]);
        } else {
          setMessages(prev => [
            ...prev.slice(0, -1),
            {
              role: 'assistant',
              content: `❌ **Помилка завантаження**: ${errorData.message || 'Не вдалося отримати відповідь від сервера. Спробуйте ще раз пізніше.'}`,
            },
          ]);
        }
        setLoading(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let partialChunk = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          const lines = (partialChunk + chunk).split('\n');
          partialChunk = lines.pop() || '';

          for (const line of lines) {
            const cleanLine = line.trim();
            if (cleanLine.startsWith('data: ')) {
              const dataStr = cleanLine.substring(6);
              if (dataStr === '[DONE]') continue;
              try {
                const json = JSON.parse(dataStr);
                const textDelta = json.choices?.[0]?.delta?.content || '';
                if (textDelta) {
                  setMessages(prev => {
                    const next = [...prev];
                    const lastIndex = next.length - 1;
                    if (lastIndex >= 0 && next[lastIndex].role === 'assistant') {
                      next[lastIndex] = {
                        ...next[lastIndex],
                        content: next[lastIndex].content + textDelta
                      };
                    }
                    return next;
                  });
                }
              } catch (e) {
                // Ignore empty or invalid JSON lines
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat Error:', error);
      setMessages(prev => [
        ...prev.slice(0, -1),
        {
          role: 'assistant',
          content: '❌ **Помилка з’єднання**: Не вдалося зв’язатися з сервером. Перевірте підключення до мережі.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Basic inline markdown rendering for bubbles
  const renderMessageContent = (text) => {
    if (!text) return '<span class="chat-typing-dots"><span>.</span><span>.</span><span>.</span></span>';

    const lines = text.split('\n');
    let inList = false;
    const renderedLines = [];

    for (let line of lines) {
      const cleanLine = line.trim();

      // Custom formatting for markdown tables if outputted
      if (cleanLine.startsWith('|')) {
        // Quick pass-through or basic formatting
        if (inList) { renderedLines.push('</ul>'); inList = false; }
        renderedLines.push(`<div class="chat-table-line">${parseInlineMarkdown(cleanLine)}</div>`);
        continue;
      }

      // H3
      if (cleanLine.startsWith('### ')) {
        if (inList) { renderedLines.push('</ul>'); inList = false; }
        renderedLines.push(`<h3>${cleanLine.substring(4)}</h3>`);
        continue;
      }

      // H2
      if (cleanLine.startsWith('## ')) {
        if (inList) { renderedLines.push('</ul>'); inList = false; }
        renderedLines.push(`<h2>${cleanLine.substring(3)}</h2>`);
        continue;
      }

      // List Items
      if (cleanLine.startsWith('- ') || cleanLine.startsWith('* ')) {
        if (!inList) { renderedLines.push('<ul class="chat-list">'); inList = true; }
        renderedLines.push(`<li>${parseInlineMarkdown(cleanLine.substring(2))}</li>`);
        continue;
      }

      // Default paragraph
      if (inList) { renderedLines.push('</ul>'); inList = false; }
      if (cleanLine === '') {
        renderedLines.push('<div class="chat-spacer"></div>');
      } else {
        renderedLines.push(`<p>${parseInlineMarkdown(line)}</p>`);
      }
    }

    if (inList) { renderedLines.push('</ul>'); }
    return renderedLines.join('');
  };

  const parseInlineMarkdown = (text) => {
    let formatted = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Bold **text**
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Inline code `code`
    formatted = formatted.replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>');

    return formatted;
  };

  return (
    <div className="tab-content chat-tab">
      {/* Key management panel */}
      <div className={`chat-settings-bar ${showKeyPanel ? 'expanded' : ''}`}>
        <div className="chat-settings-header" onClick={() => setShowKeyPanel(!showKeyPanel)}>
          <div className="chat-settings-title">
            <span>⚙️</span> Налаштування Groq API {apiKeyStatus === 'missing' ? '(Потрібен ключ)' : '(Підключено)'}
          </div>
          <button type="button" className="chat-settings-toggle">
            {showKeyPanel ? 'Сховати' : 'Показати'}
          </button>
        </div>
        
        {showKeyPanel && (
          <div className="chat-settings-body">
            <p className="chat-settings-desc">
              Для роботи ІІ-аналітика використовується безкоштовний сервіс Groq. 
              Ви можете вставити свій особистий ключ, щоб не залежати від лімітів сервера.
            </p>
            <div className="chat-settings-input-group">
              <input
                type="password"
                className="control-input chat-key-input"
                placeholder="gsk_..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <button
                type="button"
                className="btn-group-item active"
                onClick={() => saveCustomApiKey(apiKey)}
              >
                Зберегти
              </button>
              {apiKey && (
                <button
                  type="button"
                  className="btn-group-item"
                  style={{ background: 'var(--color-danger-dim)', color: 'var(--color-danger)' }}
                  onClick={() => saveCustomApiKey('')}
                >
                  Скинути
                </button>
              )}
            </div>
            <span className="chat-settings-hint">
              Ключ зберігається лише у вашому браузері (localStorage). Отримати його можна на <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer">console.groq.com</a>.
            </span>
          </div>
        )}
      </div>

      {/* Messages area */}
      <div className="chat-message-list">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-bubble-container ${msg.role}`}>
            <div className="chat-avatar">{msg.role === 'assistant' ? '🤖' : '👤'}</div>
            <div className="chat-bubble-wrapper">
              <div className="chat-bubble-header">
                {msg.role === 'assistant' ? 'ІІ-Аналітик' : 'Користувач'}
              </div>
              <div 
                className="chat-bubble"
                dangerouslySetInnerHTML={{ __html: renderMessageContent(msg.content) }}
              />
            </div>
          </div>
        ))}
        {loading && messages[messages.length - 1]?.content === '' && (
          <div className="chat-bubble-container assistant">
            <div className="chat-avatar">🤖</div>
            <div className="chat-bubble-wrapper">
              <div className="chat-bubble-header">ІІ-Аналітик</div>
              <div className="chat-bubble">
                <span className="chat-typing-dots">
                  <span>.</span><span>.</span><span>.</span>
                </span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Presets and inputs */}
      <div className="chat-controls-wrapper">
        {messages.length <= 1 && !loading && (
          <div className="chat-presets">
            {PRESETS.map((preset, index) => (
              <button
                key={index}
                type="button"
                className="chat-preset-btn"
                onClick={() => handleSend(preset.text)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
        
        <form 
          className="chat-input-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="control-input chat-input-field"
            placeholder={loading ? "Аналітик думає..." : "Запитайте про статистику тривог або прогноз..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="chat-send-btn"
            disabled={loading || !input.trim()}
          >
            <span>✈️</span>
          </button>
        </form>
      </div>
    </div>
  );
}
