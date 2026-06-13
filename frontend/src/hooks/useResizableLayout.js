import { useState, useEffect } from 'react';

export function useResizableLayout(showSidebar) {
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [chatWidth, setChatWidth] = useState(420);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [isResizingChat, setIsResizingChat] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isResizingSidebar) {
        const newWidth = e.clientX;
        const clampedWidth = Math.max(180, Math.min(450, newWidth));
        setSidebarWidth(clampedWidth);
      } else if (isResizingChat) {
        const newChatWidth = e.clientX - (showSidebar ? sidebarWidth : 0);
        const maxChatWidth = Math.max(300, window.innerWidth - (showSidebar ? sidebarWidth : 0) - 350);
        const clampedChatWidth = Math.max(300, Math.min(maxChatWidth, Math.min(800, newChatWidth)));
        setChatWidth(clampedChatWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
      setIsResizingChat(false);
    };

    if (isResizingSidebar || isResizingChat) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSidebar, isResizingChat, sidebarWidth, showSidebar]);

  useEffect(() => {
    if (isResizingSidebar || isResizingChat) {
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    } else {
      document.body.style.userSelect = 'auto';
      document.body.style.cursor = 'auto';
    }
    return () => {
      document.body.style.userSelect = 'auto';
      document.body.style.cursor = 'auto';
    };
  }, [isResizingSidebar, isResizingChat]);

  return {
    sidebarWidth,
    setSidebarWidth,
    chatWidth,
    setChatWidth,
    isResizingSidebar,
    setIsResizingSidebar,
    isResizingChat,
    setIsResizingChat,
    isResizing: isResizingSidebar || isResizingChat,
  };
}
