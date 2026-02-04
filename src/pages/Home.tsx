import { useState, useRef, useEffect } from 'react'
import { callAIAgent } from '@/utils/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  Send,
  Loader2,
  Plus,
  FileText,
  Menu,
  X,
  Settings,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Search,
  Clock,
  Lightbulb,
  AlertCircle,
} from 'lucide-react'

// Agent IDs from workflow.json
const AGENT_ID = '698291714a42b7afb79ee79b'
const RAG_ID = '6982915e7311df9b1f064395'

// TypeScript interfaces based on actual_test_response from response schema
interface KnowledgeSearchResult {
  answer: string
  sources: any[]
  confidence: number
  related_topics: any[]
  follow_up_suggestions: string[]
}

interface KnowledgeSearchResponse {
  status: 'success' | 'error'
  result: KnowledgeSearchResult
  metadata?: {
    agent_name?: string
    timestamp?: string
  }
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  result?: KnowledgeSearchResult
}

interface ChatSession {
  id: string
  title: string
  timestamp: Date
  messageCount: number
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [documentModalOpen, setDocumentModalOpen] = useState(false)
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string>('')
  const [documentCount, setDocumentCount] = useState(0)
  const [selectedSource, setSelectedSource] = useState<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Initialize with a welcome message
  useEffect(() => {
    const welcomeMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'agent',
      content: 'Welcome to Knowledge Search Assistant! Upload documents to get started, then ask me anything about them.',
      timestamp: new Date(),
    }
    setMessages([welcomeMessage])

    // Create initial session
    const initialSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: 'New Conversation',
      timestamp: new Date(),
      messageCount: 0,
    }
    setChatSessions([initialSession])
    setCurrentSessionId(initialSession.id)
  }, [])

  const handleSendMessage = async () => {
    const trimmedInput = inputValue.trim()
    if (!trimmedInput || loading) return

    // Add user message
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: trimmedInput,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      // Call agent
      const result = await callAIAgent(trimmedInput, AGENT_ID, {
        session_id: currentSessionId,
      })

      // Add agent response
      const agentMessage: Message = {
        id: `msg-${Date.now() + 1}`,
        role: 'agent',
        content: result.response.result.answer || 'I encountered an issue processing your request.',
        timestamp: new Date(),
        result: result.response.result as KnowledgeSearchResult,
      }
      setMessages(prev => [...prev, agentMessage])

      // Update session
      setChatSessions(prev =>
        prev.map(session =>
          session.id === currentSessionId
            ? { ...session, messageCount: session.messageCount + 2, title: trimmedInput.substring(0, 50) }
            : session
        )
      )
    } catch (error) {
      const errorMessage: Message = {
        id: `msg-${Date.now() + 1}`,
        role: 'agent',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: 'New Conversation',
      timestamp: new Date(),
      messageCount: 0,
    }
    setChatSessions(prev => [newSession, ...prev])
    setCurrentSessionId(newSession.id)
    setMessages([
      {
        id: `msg-${Date.now()}`,
        role: 'agent',
        content: 'New conversation started. What would you like to know?',
        timestamp: new Date(),
      },
    ])
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="h-screen flex flex-col bg-[#1a1a2e]">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-[#4f46e5]" />
            <h1 className="text-xl font-bold text-gray-900">Knowledge Search Assistant</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="secondary" className="text-sm">
            <FileText className="h-3 w-3 mr-1" />
            {documentCount} documents
          </Badge>
          <Button variant="ghost" size="icon">
            <Settings className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Chat History */}
        <aside
          className={cn(
            'bg-white border-r border-gray-200 transition-all duration-300 flex flex-col',
            sidebarOpen ? 'w-64' : 'w-0'
          )}
        >
          {sidebarOpen && (
            <div className="flex flex-col h-full">
              <div className="p-4 border-b border-gray-200">
                <Button
                  onClick={handleNewChat}
                  className="w-full bg-[#4f46e5] hover:bg-[#4338ca] text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Chat
                </Button>
              </div>

              <ScrollArea className="flex-1 p-4">
                <div className="space-y-2">
                  {chatSessions.map(session => (
                    <button
                      key={session.id}
                      onClick={() => setCurrentSessionId(session.id)}
                      className={cn(
                        'w-full text-left p-3 rounded-lg transition-colors',
                        session.id === currentSessionId
                          ? 'bg-[#4f46e5]/10 border border-[#4f46e5]/20'
                          : 'hover:bg-gray-100'
                      )}
                    >
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {session.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock className="h-3 w-3 text-gray-400" />
                        <p className="text-xs text-gray-500">
                          {session.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>

              <div className="p-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setDocumentModalOpen(true)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Manage Documents
                </Button>
              </div>
            </div>
          )}
        </aside>

        {/* Main Chat Area */}
        <main className="flex-1 flex flex-col bg-gray-50">
          {/* Messages */}
          <ScrollArea className="flex-1 p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map(message => (
                <div
                  key={message.id}
                  className={cn(
                    'flex gap-4',
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {message.role === 'agent' && (
                    <div className="w-8 h-8 rounded-full bg-[#4f46e5] flex items-center justify-center flex-shrink-0">
                      <Search className="h-4 w-4 text-white" />
                    </div>
                  )}

                  <div
                    className={cn(
                      'max-w-2xl',
                      message.role === 'user' ? 'ml-auto' : 'mr-auto'
                    )}
                  >
                    <Card
                      className={cn(
                        message.role === 'user'
                          ? 'bg-[#4f46e5] text-white border-[#4f46e5]'
                          : 'bg-white border-gray-200'
                      )}
                    >
                      <CardContent className="p-4">
                        <p className={cn(
                          'text-sm whitespace-pre-wrap',
                          message.role === 'user' ? 'text-white' : 'text-gray-900'
                        )}>
                          {message.content}
                        </p>

                        {/* Display sources inline if available */}
                        {message.result && message.result.sources && message.result.sources.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {message.result.sources.map((source: any, idx: number) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="cursor-pointer hover:bg-gray-100"
                                onClick={() => {
                                  setSelectedSource(source)
                                  setRightPanelOpen(true)
                                }}
                              >
                                [{idx + 1}]
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Confidence score */}
                        {message.result && message.result.confidence > 0 && (
                          <div className="mt-3 flex items-center gap-2">
                            <span className="text-xs text-gray-500">Confidence:</span>
                            <div className="flex-1 max-w-32 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#4f46e5]"
                                style={{ width: `${message.result.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-500">
                              {Math.round(message.result.confidence * 100)}%
                            </span>
                          </div>
                        )}

                        {/* Follow-up suggestions */}
                        {message.result && message.result.follow_up_suggestions && message.result.follow_up_suggestions.length > 0 && (
                          <div className="mt-3 space-y-2">
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <Lightbulb className="h-3 w-3" />
                              <span>Suggestions:</span>
                            </div>
                            <div className="space-y-1">
                              {message.result.follow_up_suggestions.map((suggestion, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => setInputValue(suggestion)}
                                  className="block w-full text-left text-xs text-[#4f46e5] hover:underline"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <p className="text-xs text-gray-500 mt-1 px-1">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  {message.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-gray-700">U</span>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-[#4f46e5] flex items-center justify-center flex-shrink-0">
                    <Search className="h-4 w-4 text-white" />
                  </div>
                  <Card className="bg-white border-gray-200">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#4f46e5]" />
                        <span className="text-sm text-gray-600">Searching knowledge base...</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t border-gray-200 bg-white p-4">
            <div className="max-w-4xl mx-auto">
              <div className="flex gap-2 items-end">
                <div className="flex-1 relative">
                  <Input
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask anything about your documents..."
                    className="pr-10 py-6 text-base border-gray-300 focus:border-[#4f46e5] focus:ring-[#4f46e5]"
                    disabled={loading}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    onClick={() => setDocumentModalOpen(true)}
                  >
                    <FileText className="h-4 w-4 text-gray-400" />
                  </Button>
                </div>
                <Button
                  onClick={handleSendMessage}
                  disabled={loading || !inputValue.trim()}
                  className="bg-[#4f46e5] hover:bg-[#4338ca] text-white px-6 py-6"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </main>

        {/* Right Panel - Sources */}
        <aside
          className={cn(
            'bg-white border-l border-gray-200 transition-all duration-300',
            rightPanelOpen ? 'w-80' : 'w-0'
          )}
        >
          {rightPanelOpen && (
            <div className="flex flex-col h-full">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Sources</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setRightPanelOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <ScrollArea className="flex-1 p-4">
                {selectedSource ? (
                  <Card className="border-gray-200">
                    <CardHeader>
                      <CardTitle className="text-sm">Source Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Content</p>
                        <p className="text-sm text-gray-900">{JSON.stringify(selectedSource)}</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Click a citation to view source details</p>
                  </div>
                )}

                {/* Related Topics Section */}
                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Related Topics</h4>
                  {messages
                    .filter(m => m.result?.related_topics && m.result.related_topics.length > 0)
                    .slice(-1)
                    .map(message =>
                      message.result?.related_topics.map((topic: any, idx: number) => (
                        <Badge key={idx} variant="outline" className="mr-2 mb-2">
                          {typeof topic === 'string' ? topic : JSON.stringify(topic)}
                        </Badge>
                      ))
                    )}
                </div>
              </ScrollArea>
            </div>
          )}
        </aside>

        {/* Toggle button for right panel when closed */}
        {!rightPanelOpen && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-0 top-1/2 -translate-y-1/2"
            onClick={() => setRightPanelOpen(true)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Document Management Modal */}
      <Dialog open={documentModalOpen} onOpenChange={setDocumentModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Documents</DialogTitle>
            <DialogDescription>
              Upload PDF documents to your knowledge base for searching and analysis.
            </DialogDescription>
          </DialogHeader>

          <KnowledgeBaseUpload
            ragId={RAG_ID}
            onUploadSuccess={(doc) => {
              setDocumentCount(doc.documentCount || documentCount + 1)
            }}
            onDeleteSuccess={() => {
              setDocumentCount(Math.max(0, documentCount - 1))
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
