import React from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { History, MessageSquarePlus, Trash2, MoreVertical } from 'lucide-react';
import type { ChatSession } from '@/types/chat-history';
import { formatDistanceToNow } from 'date-fns';
import { tr, enUS, ar, de, fr, es, ru, zhCN } from 'date-fns/locale';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useUILanguage } from '@/providers/ui-language-context';

interface ChatHistorySidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAll: () => void;
}

// Map UI language codes to date-fns locales
const getDateLocale = (langCode: string) => {
  const localeMap: Record<string, any> = {
    tr,
    en: enUS,
    ar,
    de,
    fr,
    es,
    ru,
    zh: zhCN,
  };
  return localeMap[langCode] || enUS;
};

const ChatHistorySidebar: React.FC<ChatHistorySidebarProps> = ({
  sessions,
  currentSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onClearAll,
}) => {
  const [open, setOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [clearAllDialogOpen, setClearAllDialogOpen] = React.useState(false);
  const [sessionToDelete, setSessionToDelete] = React.useState<string | null>(null);
  const { language: uiLanguage, t } = useUILanguage();
  
  const dateLocale = getDateLocale(uiLanguage);

  const handleDeleteClick = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessionToDelete(sessionId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (sessionToDelete) {
      onDeleteSession(sessionToDelete);
      setSessionToDelete(null);
    }
    setDeleteDialogOpen(false);
  };

  const handleClearAllConfirm = () => {
    onClearAll();
    setClearAllDialogOpen(false);
    setOpen(false);
  };

  const handleNewChat = () => {
    onNewChat();
    setOpen(false);
  };

  const handleSelectSession = (sessionId: string) => {
    onSelectSession(sessionId);
    setOpen(false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button 
            variant="ghost" 
            size="icon" 
            title={t('chatHistory.title')}
          >
            <History className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[280px] sm:w-[400px] flex flex-col p-4 sm:p-6">
          <SheetHeader className="flex-shrink-0 space-y-1 sm:space-y-2">
            <SheetTitle className="text-base sm:text-lg">{t('chatHistory.title')}</SheetTitle>
            <SheetDescription className="text-xs sm:text-sm">
              {t('chatHistory.description')}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-2 sm:gap-3 mt-3 sm:mt-4 flex-1 min-h-0">
            <div className="flex-shrink-0 flex gap-2">
              <Button onClick={handleNewChat} className="flex-1 h-9 text-sm">
                <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {t('chatHistory.newChat')}
              </Button>

              {sessions.length > 0 && (
                <Button
                  onClick={() => setClearAllDialogOpen(true)}
                  variant="outline"
                  size="sm"
                  className="h-9 px-3"
                >
                  <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Button>
              )}
            </div>

            <ScrollArea className="flex-1 pr-2 -mr-2 sm:pr-3 sm:-mr-3">
              {sessions.length === 0 ? (
                <div className="text-center text-xs sm:text-sm text-muted-foreground py-6 sm:py-8">
                  {t('chatHistory.empty')}
                </div>
              ) : (
                <div className="space-y-1.5 sm:space-y-2 pb-2">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className={`group relative rounded-lg border p-2 sm:p-3 hover:bg-accent cursor-pointer transition-colors ${
                        session.id === currentSessionId
                          ? 'bg-accent border-primary'
                          : 'border-border'
                      }`}
                      onClick={() => handleSelectSession(session.id)}
                    >
                      <div className="pr-7 sm:pr-8">
                        <div className="space-y-0.5 sm:space-y-1">
                          <div className="font-medium text-xs sm:text-sm line-clamp-2 break-words leading-tight">
                            {session.title || t('chatHistory.defaultTitle')}
                          </div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 sm:gap-y-1">
                            <span className="whitespace-nowrap">
                              {formatDistanceToNow(session.updatedAt, {
                                addSuffix: true,
                                locale: dateLocale,
                              })}
                            </span>
                            <span className="hidden sm:inline">•</span>
                            <span className="whitespace-nowrap">
                              {session.messageCount}{' '}
                              {t('chatHistory.messageCount')}
                            </span>
                          </div>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 sm:h-7 sm:w-7 flex-shrink-0 opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 sm:top-2 sm:right-2"
                            >
                              <MoreVertical className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteClick(session.id, e as any);
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              {t('chatHistory.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Single Session Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-lg">
          <AlertDialogHeader className="space-y-2">
            <AlertDialogTitle className="text-base sm:text-lg">
              {t('chatHistory.deleteDialog.title')}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              {t('chatHistory.deleteDialog.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
            <AlertDialogCancel className="mt-0 w-full sm:w-auto">
              {t('chatHistory.deleteDialog.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="w-full sm:w-auto">
              {t('chatHistory.deleteDialog.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear All Dialog */}
      <AlertDialog open={clearAllDialogOpen} onOpenChange={setClearAllDialogOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-lg">
          <AlertDialogHeader className="space-y-2">
            <AlertDialogTitle className="text-base sm:text-lg">
              {t('chatHistory.clearAllDialog.title')}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              {t('chatHistory.clearAllDialog.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
            <AlertDialogCancel className="mt-0 w-full sm:w-auto">
              {t('chatHistory.clearAllDialog.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleClearAllConfirm} className="w-full sm:w-auto bg-destructive hover:bg-destructive/90">
              {t('chatHistory.clearAllDialog.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ChatHistorySidebar;
