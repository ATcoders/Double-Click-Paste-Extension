// Add a small delay to ensure the page is fully loaded
setTimeout(() => {
  console.log("Double Click Paste extension loaded");
  
  document.addEventListener("dblclick", async (e) => {
    const target = e.target;
    
    console.log("Double click detected on:", target.tagName, target);

    // More comprehensive check for pasteable elements
    const isPasteable = (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable ||
      target.contentEditable === "true" ||
      target.getAttribute("contenteditable") === "true"
    );

    if (isPasteable && !target.disabled && !target.readOnly) {
      // Prevent default double-click behavior
      e.preventDefault();
      e.stopPropagation();
      
      console.log("Attempting to paste into element");
      
      // Visual feedback
      const originalBorder = target.style.border;
      target.style.border = "2px solid #4CAF50";
      
      target.focus(); // ensure the element is focused

      try {
        // First try the modern clipboard API
        const text = await navigator.clipboard.readText();
        console.log("Clipboard text retrieved:", text.substring(0, 50) + "...");

        if (target.isContentEditable || target.contentEditable === "true") {
          // For contenteditable elements
          const selection = window.getSelection();
          
          // If no selection, create one at the end
          if (!selection.rangeCount) {
            const range = document.createRange();
            range.selectNodeContents(target);
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
          }
          
          const range = selection.getRangeAt(0);
          range.deleteContents();
          range.insertNode(document.createTextNode(text));

          // move cursor to end of inserted text
          range.collapse(false);
          selection.removeAllRanges();
          selection.addRange(range);
          
          // Trigger input events for frameworks
          target.dispatchEvent(new Event('input', { bubbles: true }));
          target.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          // For input and textarea elements
          const start = target.selectionStart || 0;
          const end = target.selectionEnd || 0;
          
          if (typeof target.setRangeText === 'function') {
            target.setRangeText(text, start, end, "end");
          } else {
            // Fallback for older browsers
            const value = target.value || '';
            target.value = value.slice(0, start) + text + value.slice(end);
            target.selectionStart = target.selectionEnd = start + text.length;
          }
          
          // Trigger events for frameworks like React/Angular
          target.dispatchEvent(new Event('input', { bubbles: true }));
          target.dispatchEvent(new Event('change', { bubbles: true }));
        }
        
        console.log("Paste successful");
        
      } catch (err) {
        console.error("Clipboard read failed, trying fallback methods:", err);
        
        // Fallback method 1: Try execCommand
        try {
          target.focus();
          const success = document.execCommand('paste');
          if (success) {
            console.log("Fallback paste successful");
          } else {
            throw new Error("execCommand failed");
          }
        } catch (execErr) {
          console.error("execCommand failed:", execErr);
          
          // Fallback method 2: Create temporary textarea
          try {
            const tempTextarea = document.createElement('textarea');
            tempTextarea.style.position = 'fixed';
            tempTextarea.style.opacity = '0';
            tempTextarea.style.top = '-9999px';
            tempTextarea.style.left = '-9999px';
            document.body.appendChild(tempTextarea);
            
            tempTextarea.focus();
            document.execCommand('paste');
            
            const pastedText = tempTextarea.value;
            document.body.removeChild(tempTextarea);
            
            if (pastedText) {
              if (target.isContentEditable || target.contentEditable === "true") {
                target.innerText += pastedText;
              } else {
                target.value += pastedText;
              }
              target.dispatchEvent(new Event('input', { bubbles: true }));
              target.dispatchEvent(new Event('change', { bubbles: true }));
              console.log("Temporary textarea fallback successful");
            } else {
              throw new Error("No text pasted");
            }
          } catch (tempErr) {
            console.error("All paste methods failed:", tempErr);
            // Show user notification
            showNotification("Paste failed. Try Ctrl+V manually.", "error");
          }
        }
      }
      
      // Remove visual feedback after a short delay
      setTimeout(() => {
        target.style.border = originalBorder;
      }, 500);
    }
  });
  
  // Function to show notifications
  function showNotification(message, type = "success") {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 10px 15px;
      background: ${type === 'error' ? '#f44336' : '#4CAF50'};
      color: white;
      border-radius: 4px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);
  }
  
  // Additional event listener for dynamic content (like CodeTantra's code editors)
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if new elements are code editors or input fields
            const newInputs = node.querySelectorAll('input, textarea, [contenteditable="true"]');
            if (newInputs.length > 0) {
              console.log("New input elements detected:", newInputs.length);
            }
          }
        });
      }
    });
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
}, 1000); // 1 second delay to ensure page is fully loaded