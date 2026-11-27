import { useCallback, useEffect, useRef, useState } from 'react'
import { MdSupportAgent, MdSend, MdLock, MdLockOpen } from 'react-icons/md'
import {
  getAdminSupportConversations,
  getAdminSupportMessages,
  markAdminSupportConversationRead,
  sendAdminSupportReply,
  updateAdminSupportSession,
} from '../services/api'
import './AdminSupportInbox.css'

export default function AdminSupportInbox({ embedded = false }) {
  const [conversations, setConversations] = useState([])
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [updatingSession, setUpdatingSession] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await getAdminSupportConversations()
      if (!data?.success) return
      setConversations(data.data)
      setSelectedUserId(current => current || data.data[0]?.user_id || null)
    } catch {
      setError('Unable to load the support inbox.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
    const interval = window.setInterval(loadConversations, 5000)
    return () => window.clearInterval(interval)
  }, [loadConversations])

  useEffect(() => {
    if (!selectedUserId) {
      setMessages([])
      return undefined
    }
    let active = true
    const loadMessages = async () => {
      try {
        const { data } = await getAdminSupportMessages(selectedUserId)
        if (active && data?.success) {
          setMessages(data.data)
          const hasUnreadMessages = data.data.some(message => message.sender_role === 'tourist' && !message.read_by_admin)
          if (hasUnreadMessages) {
            await markAdminSupportConversationRead(selectedUserId)
            if (active) loadConversations()
          }
        }
      } catch {
        if (active) setError('Unable to load this conversation.')
      }
    }
    loadMessages()
    const interval = window.setInterval(loadMessages, 3000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [selectedUserId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const selectedConversation = conversations.find(item => Number(item.user_id) === Number(selectedUserId))
  const customer = selectedConversation?.customer
  const sessionIsOpen = customer?.support_status !== 'closed'

  const toggleSession = async () => {
    if (!selectedUserId || updatingSession) return
    setUpdatingSession(true)
    setError('')
    try {
      const { data } = await updateAdminSupportSession(selectedUserId, sessionIsOpen ? 'closed' : 'open')
      if (data?.success) await loadConversations()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update this support session.')
    } finally {
      setUpdatingSession(false)
    }
  }

  const submitReply = async (event) => {
    event.preventDefault()
    const message = draft.trim()
    if (!message || !selectedUserId || sending || !sessionIsOpen) return
    setSending(true)
    setError('')
    try {
      const { data } = await sendAdminSupportReply(selectedUserId, message)
      if (data?.success) {
        setMessages(current => [...current, data.data])
        setDraft('')
        loadConversations()
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Reply could not be sent. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const Wrapper = embedded ? 'section' : 'main'

  return (
    <Wrapper className={embedded ? 'support-embedded' : 'support-page support-admin-page'}>
      {embedded ? (
        <div className="admin-card-header">
          <div className="admin-card-title"><MdSupportAgent /> Tourist messages</div>
          <span className="support-inline-count">{conversations.length} conversations</span>
        </div>
      ) : (
        <header className="support-heading">
          <div className="support-heading-icon"><MdSupportAgent /></div>
          <div>
            <div className="support-eyebrow">ADMIN OPERATIONS</div>
            <h1>Support inbox</h1>
            <p>Respond to messages from tourists using TourSafe.</p>
          </div>
        </header>
      )}

      <section className={`support-inbox ${embedded ? 'support-inbox-embedded' : ''}`} aria-label="Tourist support inbox">
        <aside className="support-conversation-list">
          <div className="support-list-heading">Conversations <span>{conversations.length}</span></div>
          {loading && <p className="support-list-empty">Loading conversations...</p>}
          {!loading && conversations.length === 0 && <p className="support-list-empty">No support messages yet.</p>}
          {conversations.map(conversation => {
            const isSelected = Number(conversation.user_id) === Number(selectedUserId)
            return (
              <button
                className={`support-conversation ${isSelected ? 'support-conversation-selected' : ''}`}
                key={conversation.user_id}
                onClick={() => setSelectedUserId(conversation.user_id)}
              >
                <span className="support-conversation-avatar">{conversation.customer?.name?.[0]?.toUpperCase() || '?'}</span>
                <span className="support-conversation-copy">
                  <strong>{conversation.customer?.name || 'Tourist'}</strong>
                  <span>{conversation.message}</span>
                  <span className={`support-list-session-status ${conversation.customer?.support_status === 'closed' ? 'support-session-closed' : 'support-session-open'}`}>
                    {conversation.customer?.support_status === 'closed' ? 'Closed' : 'Open'}
                  </span>
                  <time>{new Date(conversation.createdAt || conversation.created_at).toLocaleString()}</time>
                </span>
              </button>
            )
          })}
        </aside>

        <div className="support-thread">
          {customer ? (
            <>
              <div className="support-thread-heading">
                <span className="support-conversation-avatar">{customer.name?.[0]?.toUpperCase() || '?'}</span>
                <div className="support-customer-details">
                  <strong>{customer.name}</strong>
                  <span>{customer.email}</span>
                  <span className={`support-session-status ${sessionIsOpen ? 'support-session-open' : 'support-session-closed'}`}>
                    {sessionIsOpen ? 'Session open' : 'Session closed'}
                  </span>
                </div>
                <button
                  type="button"
                  className={`support-session-toggle ${sessionIsOpen ? 'support-session-close' : 'support-session-reopen'}`}
                  onClick={toggleSession}
                  disabled={updatingSession}
                >
                  {sessionIsOpen ? <MdLock /> : <MdLockOpen />}
                  {updatingSession ? 'Updating...' : sessionIsOpen ? 'Close session' : 'Reopen session'}
                </button>
              </div>
              <div className="support-messages" aria-live="polite">
                {messages.map(message => (
                  <article className={`support-message ${message.sender_role === 'admin' ? 'support-message-admin' : 'support-message-tourist'}`} key={message.id}>
                    <div className="support-message-author">{message.sender_role === 'admin' ? 'Safety team' : customer.name}</div>
                    <p>{message.message}</p>
                    <time>{new Date(message.createdAt || message.created_at).toLocaleString()}</time>
                  </article>
                ))}
                <div ref={bottomRef} />
              </div>
              {error && <div className="support-error" role="alert">{error}</div>}
              {!sessionIsOpen && (
                <div className="support-session-notice">
                  This session is closed. New tourist messages will reopen it automatically.
                </div>
              )}
              <form className="support-composer" onSubmit={submitReply}>
                <textarea
                  value={draft}
                  onChange={event => setDraft(event.target.value)}
                  placeholder={sessionIsOpen ? 'Write a reply...' : 'Reopen the session to reply'}
                  aria-label="Write a reply"
                  maxLength={5000}
                  rows={2}
                  disabled={!sessionIsOpen}
                />
                <button type="submit" disabled={!draft.trim() || sending || !sessionIsOpen} title="Send reply" aria-label="Send reply">
                  <MdSend />
                </button>
              </form>
            </>
          ) : (
            <div className="support-empty"><MdSupportAgent /><strong>Select a conversation</strong><span>Tourist messages will appear in this inbox.</span></div>
          )}
        </div>
      </section>
      {error && !selectedUserId && <div className="support-error" role="alert">{error}</div>}
    </Wrapper>
  )
}