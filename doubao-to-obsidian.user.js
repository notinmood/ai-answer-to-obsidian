// ==UserScript==
// @name         Doubao to Obsidian
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  将豆包回答保存到Obsidian
// @author       You
// @match        https://www.doubao.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      localhost
// @connect      127.0.0.1
// ==/UserScript==

(function() {
"use strict";


// src/config.js
var CONFIG = {
  apiKey: "e648dc3391038dd7caa51ef9c612264a575fbb73fa0b805e58ebb46a0806f577",
  apiBaseUrl: "http://127.0.0.1:27123",
  savePath: "Inbox/doubao",
  buttonText: "\u4FDD\u5B58\u5230Obsidian",
  buttonTextSaving: "\u4FDD\u5B58\u4E2D...",
  buttonTextSaved: "\u5DF2\u4FDD\u5B58",
  buttonTextFailed: "\u4FDD\u5B58\u5931\u8D25"
};
function initConfig() {
  const savedKey = GM_getValue("obsidian_api_key", "");
  if (savedKey) {
    CONFIG.apiKey = savedKey;
  }
}

// src/ui.js
var buttonStyles = `
    .obsidian-save-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 4px 8px;
        margin-left: 8px;
        font-size: 12px;
        line-height: 1;
        color: #666;
        background: transparent;
        border: 1px solid #ddd;
        border-radius: 4px;
        cursor: pointer;
        transition: all 0.2s;
    }
    .obsidian-save-btn:hover {
        background: #f5f5f5;
        border-color: #999;
    }
    .obsidian-save-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
    .obsidian-save-btn.saving {
        color: #999;
    }
    .obsidian-save-btn.saved {
        color: #52c41a;
        border-color: #52c41a;
    }
    .obsidian-save-btn.failed {
        color: #ff4d4f;
        border-color: #ff4d4f;
    }
`;
function createSaveButton() {
  const btn = document.createElement("button");
  btn.className = "obsidian-save-btn";
  btn.textContent = CONFIG.buttonText;
  btn.type = "button";
  return btn;
}
function hasSaveButton(actionBar) {
  return actionBar.querySelector(".obsidian-save-btn") !== null;
}
function injectSaveButton(actionBar, handleSaveClick2) {
  if (hasSaveButton(actionBar)) {
    return;
  }
  const saveBtn = createSaveButton();
  actionBar.appendChild(saveBtn);
  saveBtn.addEventListener("click", function(e) {
    e.preventDefault();
    e.stopPropagation();
    handleSaveClick2(saveBtn);
  });
}

// src/extractor.js
function findAnswerContainer(actionBar) {
  let ancestor = actionBar;
  for (let i = 0; i < 6; i++) {
    ancestor = ancestor.parentElement;
    if (!ancestor) return null;
    const contentEl = ancestor.querySelector(
      '[class*="message-content"], [class*="markdown"], [class*="answer-content"], [class*="bot-content"], [class*="assistant-message"]'
    );
    if (contentEl) {
      return contentEl;
    }
    const hasAnswerContent = ancestor.querySelector("p, h1, h2, h3, pre, ul, ol");
    const hasActionBar = ancestor.querySelector(".message-action-bar-raqbg0");
    if (hasAnswerContent && hasActionBar) {
      const clone = ancestor.cloneNode(true);
      clone.querySelectorAll('.message-action-bar-raqbg0, .obsidian-save-btn, [class*="action-bar"], [class*="message-footer"]').forEach((el) => el.remove());
      return clone;
    }
  }
  return null;
}
function extractQuestionTitle() {
  const input = document.querySelector('textarea[placeholder*="\u63D0\u95EE"], textarea[placeholder*="\u8F93\u5165"], input[placeholder*="\u63D0\u95EE"]');
  if (input && input.value.trim()) {
    return input.value.trim().substring(0, 50);
  }
  const titleEl = document.querySelector(
    '[class*="chat-title"], [class*="conversation-title"], [class*="message-title"], .chat-header h1, .chat-header h2, [class*="header-title"]'
  );
  if (titleEl) {
    const t = titleEl.textContent.trim();
    if (t && t.length > 2) return t.substring(0, 50);
  }
  const sidebarChat = document.querySelector(
    '[class*="chat-list"] [class*="active"], [class*="conversation-list"] [class*="active"], [class*="chat-item"][class*="selected"], [class*="conversation-item"][class*="active"]'
  );
  if (sidebarChat) {
    const t = sidebarChat.textContent.trim();
    if (t && t.length > 2) return t.substring(0, 50);
  }
  const sidebarTitle = document.querySelector(
    '.sidebar [class*="title"], .sidebar [class*="name"], [class*="sidebar"] [class*="active"] [class*="title"], [class*="sidebar"] [class*="active"] [class*="name"]'
  );
  if (sidebarTitle) {
    const t = sidebarTitle.textContent.trim();
    if (t && t.length > 2) return t.substring(0, 50);
  }
  const pageTitle = document.querySelector("title");
  if (pageTitle) {
    const t = pageTitle.textContent.trim().split("-")[0].trim();
    if (t && t.length > 2 && t.length < 60) return t.substring(0, 50);
  }
  const firstUserMsg = document.querySelector(
    '[class*="user-message"]:first-child, [class*="user Msg"]:first-child, [role="user"]:first-child'
  );
  if (firstUserMsg) {
    return firstUserMsg.textContent.trim().substring(0, 50);
  }
  return "\u8C46\u5305\u56DE\u7B54_" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}

// src/converter.js
function isInsidePre(node) {
  let parent = node.parentElement;
  while (parent) {
    if (parent.tagName.toLowerCase() === "pre") return true;
    parent = parent.parentElement;
  }
  return false;
}
function convertToMarkdown(element) {
  let result = "";
  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      result += node.textContent;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName.toLowerCase();
    switch (tag) {
      case "h1":
        result += "# ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "h2":
        result += "## ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "h3":
        result += "### ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "h4":
        result += "#### ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "h5":
        result += "##### ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "h6":
        result += "###### ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "p":
      case "div":
      case "span":
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "br":
        result += "\n";
        break;
      case "strong":
      case "b":
        result += "**";
        node.childNodes.forEach(walk);
        result += "**";
        break;
      case "em":
      case "i":
        result += "*";
        node.childNodes.forEach(walk);
        result += "*";
        break;
      case "code":
        if (isInsidePre(node)) {
          break;
        }
        result += "`";
        node.childNodes.forEach(walk);
        result += "`";
        break;
      case "pre":
        const preCode = node.querySelector("code");
        let lang = "";
        if (preCode && preCode.className) {
          const match = preCode.className.match(/language-(\w+)/);
          if (match) lang = match[1];
        }
        result += "\n```" + lang + "\n" + node.textContent + "\n```\n\n";
        break;
      case "ul":
        result += "\n";
        node.childNodes.forEach(walk);
        result += "\n";
        break;
      case "ol":
        result += "\n";
        node.childNodes.forEach(walk);
        result += "\n";
        break;
      case "li":
        result += "- ";
        node.childNodes.forEach(walk);
        result += "\n";
        break;
      case "a":
        result += "[";
        node.childNodes.forEach(walk);
        result += "](" + (node.href || "") + ")";
        break;
      case "img":
        result += "![" + (node.alt || "image") + "](" + (node.src || "") + ")";
        break;
      case "blockquote":
        result += "> ";
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      case "hr":
        result += "\n---\n\n";
        break;
      default:
        node.childNodes.forEach(walk);
    }
  }
  walk(element);
  let md = result.replace(/\n{3,}/g, "\n\n").trim();
  const h1Match = md.match(/^#+\s/m);
  const highestLevel = h1Match ? h1Match[0].replace("#", "").length : 0;
  if (highestLevel === 1 || highestLevel === 3) {
    const offset = highestLevel === 1 ? 1 : -1;
    md = md.replace(/^(#{1,6})\s/gm, function(match, hashes) {
      const newLevel = Math.max(1, Math.min(6, hashes.length + offset));
      return "#".repeat(newLevel) + " ";
    });
  }
  return md;
}
function htmlToMarkdown(html) {
  const temp = document.createElement("div");
  temp.innerHTML = html;
  return convertToMarkdown(temp);
}

// src/filename.js
function sanitizeFilename(name) {
  return name.replace(/[\/\\?*:|"<>]/g, "-").replace(/\s+/g, "_").substring(0, 100);
}

// src/saver.js
function saveToObsidian(content, filename) {
  return new Promise(function(resolve, reject) {
    const path = CONFIG.savePath + "/" + filename + ".md";
    const url = CONFIG.apiBaseUrl + "/vault/" + encodeURIComponent(path);
    if (!CONFIG.apiKey) {
      const key = prompt("\u8BF7\u8F93\u5165Obsidian Local REST API\u7684API Key\uFF1A");
      if (key) {
        CONFIG.apiKey = key;
        GM_setValue("obsidian_api_key", key);
      } else {
        reject(new Error("\u672A\u8BBE\u7F6EAPI Key"));
        return;
      }
    }
    const headers = {
      "Content-Type": "text/plain",
      "Authorization": "Bearer " + CONFIG.apiKey
    };
    GM_xmlhttpRequest({
      method: "PUT",
      url,
      headers,
      data: content,
      onload: function(response) {
        if (response.status === 200 || response.status === 201 || response.status === 204) {
          resolve(response.responseText);
        } else if (response.status === 401) {
          reject(new Error("API Key\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u8BBE\u7F6E"));
          CONFIG.apiKey = "";
          GM_setValue("obsidian_api_key", "");
        } else {
          reject(new Error("\u4FDD\u5B58\u5931\u8D25: HTTP " + response.status));
        }
      },
      onerror: function() {
        reject(new Error("\u65E0\u6CD5\u8FDE\u63A5\u5230Obsidian\uFF0C\u8BF7\u786E\u8BA4\u63D2\u4EF6\u5DF2\u542F\u7528"));
      }
    });
  });
}

// src/main.js
function handleSaveClick(btn) {
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = CONFIG.buttonTextSaving;
  btn.className = "obsidian-save-btn saving";
  try {
    const actionBar = btn.closest(".message-action-bar-raqbg0");
    if (!actionBar) throw new Error("\u672A\u627E\u5230\u64CD\u4F5C\u680F");
    const answerContainer = findAnswerContainer(actionBar);
    console.log("[Doubao to Obsidian] answerContainer:", answerContainer ? answerContainer.className : "null");
    console.log("[Doubao to Obsidian] innerHTML length:", answerContainer ? answerContainer.innerHTML.length : 0);
    console.log("[Doubao to Obsidian] innerText:", answerContainer ? answerContainer.innerText.substring(0, 100) : "null");
    if (!answerContainer) throw new Error("\u672A\u627E\u5230\u56DE\u7B54\u5185\u5BB9");
    const questionTitle = extractQuestionTitle();
    const filename = sanitizeFilename(questionTitle);
    const content = htmlToMarkdown(answerContainer.innerHTML);
    console.log("[Doubao to Obsidian] markdown length:", content.length);
    console.log("[Doubao to Obsidian] markdown preview:", content.substring(0, 200));
    const pad = (n) => n.toString().padStart(2, "0");
    const now = /* @__PURE__ */ new Date();
    const ts = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
    const finalFilename = ts + "-\u3010" + filename + "\u3011";
    saveToObsidian(content, finalFilename).then(function() {
      btn.textContent = CONFIG.buttonTextSaved;
      btn.className = "obsidian-save-btn saved";
      setTimeout(function() {
        btn.disabled = false;
        btn.textContent = CONFIG.buttonText;
        btn.className = "obsidian-save-btn";
      }, 2e3);
    }).catch(function(error) {
      btn.textContent = CONFIG.buttonTextFailed;
      btn.className = "obsidian-save-btn failed";
      btn.title = error.message;
      console.error("[Doubao to Obsidian] \u4FDD\u5B58\u5931\u8D25:", error);
      setTimeout(function() {
        btn.disabled = false;
        btn.textContent = CONFIG.buttonText;
        btn.className = "obsidian-save-btn";
        btn.title = "";
      }, 3e3);
    });
  } catch (error) {
    btn.textContent = CONFIG.buttonTextFailed;
    btn.className = "obsidian-save-btn failed";
    btn.title = error.message;
    console.error("[Doubao to Obsidian] \u4FDD\u5B58\u5931\u8D25:", error);
    setTimeout(function() {
      btn.disabled = false;
      btn.textContent = CONFIG.buttonText;
      btn.className = "obsidian-save-btn";
      btn.title = "";
    }, 3e3);
  }
}
function observeAndInject() {
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      mutation.addedNodes.forEach(function(node) {
        if (node.nodeType !== 1) return;
        if (node.matches && node.matches(".message-action-bar-raqbg0")) {
          injectSaveButton(node, handleSaveClick);
        }
        if (node.querySelectorAll) {
          const actionBars = node.querySelectorAll(".message-action-bar-raqbg0");
          actionBars.forEach(function(bar) {
            injectSaveButton(bar, handleSaveClick);
          });
        }
      });
    });
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  document.querySelectorAll(".message-action-bar-raqbg0").forEach(function(bar) {
    injectSaveButton(bar, handleSaveClick);
  });
}
initConfig();
var styleSheet = document.createElement("style");
styleSheet.textContent = buttonStyles;
document.head.appendChild(styleSheet);
setTimeout(function() {
  if (CONFIG.apiKey) {
    GM_xmlhttpRequest({
      method: "GET",
      url: CONFIG.apiBaseUrl + "/",
      headers: { "Authorization": "Bearer " + CONFIG.apiKey },
      onload: function(response) {
        if (response.status !== 200) {
          console.warn("[Doubao to Obsidian] API\u8FDE\u63A5\u5F02\u5E38");
        }
      },
      onerror: function() {
        console.warn("[Doubao to Obsidian] \u65E0\u6CD5\u8FDE\u63A5\u5230Obsidian");
      }
    });
  }
}, 5e3);
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", observeAndInject);
} else {
  observeAndInject();
}

})();
