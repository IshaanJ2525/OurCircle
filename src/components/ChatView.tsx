import React, { useEffect, useRef, useState } from 'react';
import { NotebookPen, Send, Trash2 } from 'lucide-react';
import { ChatMessage, CircleType, FamilyMember, MessageType } from '../types/family';
import { deleteChatMessage, sendChatMessage } from '../lib/familyService';
import { getCircleConfig } from '../lib/circleConfig';
import { avatarClasses, getInitials } from '../lib/utils';

interface ChatViewProps {
  familyId: string;
  familyName: string;
  circleType?: CircleType;
  currentMember: FamilyMember | undefined;
  messages: ChatMessage[];
}

export const ChatView: React.FC<ChatViewProps> = ({
  familyId,
  familyName,
  circleType,
  currentMember,
  messages,
}) => {
  const cfg = getCircleConfig(circleType);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (customText?: string, messageType: MessageType = 'text') => {
    const content = (customText ?? text).trim();
    if (!content || !currentMember) return;
    setSending(true);
    try {
      await sendChatMessage({
        familyId,
        text: content,
        messageType,
        senderId: currentMember.uid,
        senderName: currentMember.displayName,
        senderColor: currentMember.avatarColor,
      });
      if (!customText) setText('');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (msg: ChatMessage) => {
    if (!msg.createdAt?.toDate) return 'Pending...';
    return msg.createdAt.toDate().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col h-full bento-card squircle-card overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E6E6E4]/70 dark:border-[#2C2C30] liquid-glass-subtle flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {cfg.isSolo && (
            <NotebookPen className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF] shrink-0" />
          )}
          <div className="min-w-0">
            <h1 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {cfg.isSolo ? 'Private Notes' : `${familyName} ${cfg.chatTitleSuffix}`}
            </h1>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
              {cfg.chatSubtitle}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-[#6E6E73] dark:text-[#98989D] shrink-0">
          {messages.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 bg-transparent">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center p-5">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                {cfg.isSolo ? 'No notes yet' : 'No messages yet'}
              </p>
              <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                {cfg.isSolo
                  ? 'Tap a quick tag below or jot down a reminder.'
                  : 'Tap a quick update below or write a message.'}
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine = currentMember?.uid === msg.senderId;
            const prevSame = idx > 0 && messages[idx - 1].senderId === msg.senderId;
            const av = avatarClasses(msg.senderColor);

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-1.5 ${
                  isMine ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isMine && (
                  <div className="w-6 shrink-0">
                    {!prevSame && (
                      <div
                        className={`w-6 h-6 squircle-icon ${av.bg} ${av.text} flex items-center justify-center text-[11px] font-semibold`}
                      >
                        {getInitials(msg.senderName)}
                      </div>
                    )}
                  </div>
                )}

                <div
                  className={`group max-w-[82%] squircle-tile px-3.5 py-2 ${
                    isMine
                      ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white'
                      : 'liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7]'
                  }`}
                >
                  {!isMine && !prevSame && (
                    <p className="text-[11px] font-semibold text-[#0066CC] dark:text-[#0A84FF] mb-0.5">
                      {msg.senderName}
                    </p>
                  )}
                  {msg.messageType !== 'text' && (
                    <p
                      className={`text-[11px] font-medium mb-0.5 ${
                        isMine ? 'text-blue-100' : 'text-[#0066CC] dark:text-[#0A84FF]'
                      }`}
                    >
                      {msg.messageType === 'arrival'
                        ? cfg.isSolo
                          ? 'Check-in'
                          : 'Arrival Update'
                        : msg.messageType === 'reminder'
                          ? 'Reminder'
                          : 'Grocery Update'}
                    </p>
                  )}
                  <p className="text-sm leading-snug whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>
                  <div
                    className={`mt-1 flex items-center justify-end gap-1.5 text-[11px] font-mono ${
                      isMine ? 'text-blue-100' : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    <span>{formatTime(msg)}</span>
                    {isMine && (
                      <button
                        type="button"
                        onClick={() => deleteChatMessage(familyId, msg.id)}
                        aria-label="Delete message"
                        className="opacity-80 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="liquid-glass-subtle border-t border-[#E6E6E4]/70 dark:border-[#2C2C30] px-3 py-2.5 space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(cfg.isSolo
            ? [
                {
                  label: 'Focused at home',
                  type: 'arrival' as MessageType,
                  body: 'Check-in: Focused at home.',
                },
                {
                  label: 'Errand run',
                  type: 'grocery' as MessageType,
                  body: 'Stepping out for errands and groceries.',
                },
                {
                  label: 'Day wrap-up',
                  type: 'text' as MessageType,
                  body: 'Wrapping up tasks for the day.',
                },
              ]
            : cfg.type === 'friends'
              ? [
                  {
                    label: 'On my way',
                    type: 'arrival' as MessageType,
                    body: `${currentMember?.displayName || 'I'} am on the way!`,
                  },
                  {
                    label: 'At the store',
                    type: 'grocery' as MessageType,
                    body: `${currentMember?.displayName || 'I'} am at the store — add anything we need.`,
                  },
                  {
                    label: 'Free tonight',
                    type: 'text' as MessageType,
                    body: `${currentMember?.displayName || 'I'} am free tonight — anyone up for plans?`,
                  },
                ]
              : [
                  {
                    label: 'Heading home',
                    type: 'arrival' as MessageType,
                    body: `${currentMember?.displayName || 'I'} am heading home now.`,
                  },
                  {
                    label: 'At the store',
                    type: 'grocery' as MessageType,
                    body: `${currentMember?.displayName || 'I'} am at the grocery store — add items if you need anything.`,
                  },
                  {
                    label: 'Dinner in 15m',
                    type: 'text' as MessageType,
                    body: 'Dinner will be ready in 15 minutes!',
                  },
                ]
          ).map((quick) => (
            <button
              key={quick.label}
              type="button"
              onClick={() => handleSend(quick.body, quick.type)}
              className="min-h-[34px] px-3 squircle-icon bg-[#F2F2F0] dark:bg-[#2C2C30] hover:bg-[#E6E6E4] dark:hover:bg-[#38383E] text-[#1D1D1F] dark:text-[#F5F5F7] text-[11px] font-medium whitespace-nowrap shrink-0 tap-feedback cursor-pointer"
            >
              {quick.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={cfg.chatPlaceholder}
            maxLength={1000}
            className="flex-1 min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm placeholder:text-[#6E6E73] dark:placeholder:text-[#98989D]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label={cfg.isSolo ? 'Save note' : 'Send message'}
            className="min-h-[44px] min-w-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] disabled:opacity-45 text-white flex items-center justify-center tap-feedback cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
