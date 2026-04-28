// ==UserScript==
// @name         AI Answer to Obsidian
// @namespace    http://tampermonkey.net/
// @version      3.0.0
// @description  将AI回答（豆包/Kimi）保存到Obsidian
// @author       You
// @match        https://www.doubao.com/*
// @match        https://kimi.moonshot.cn/*
// @match        https://www.kimi.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      localhost
// @connect      127.0.0.1
// ==/UserScript==

(function() {
"use strict";


// src/adapters/doubao.ts
var doubaoAdapter = {
  name: "doubao",
  savePath: "Inbox/doubao",
  logPrefix: "[Doubao to Obsidian]",
  fallbackTitle: "\u8C46\u5305\u56DE\u7B54",
  matchUrl(hostname) {
    return hostname.includes("doubao.com");
  },
  selectors: {
    actionBar: ".message-action-bar-raqbg0",
    answerContent: [
      '[class*="message-content"]',
      '[class*="markdown"]',
      '[class*="answer-content"]',
      '[class*="bot-content"]',
      '[class*="assistant-message"]'
    ],
    questionInput: 'textarea[placeholder*="\u63D0\u95EE"], textarea[placeholder*="\u8F93\u5165"], input[placeholder*="\u63D0\u95EE"]',
    chatTitle: '[class*="chat-title"], [class*="conversation-title"], [class*="message-title"], .chat-header h1, .chat-header h2, [class*="header-title"]',
    activeSidebarChat: '[class*="chat-list"] [class*="active"], [class*="conversation-list"] [class*="active"], [class*="chat-item"][class*="selected"], [class*="conversation-item"][class*="active"]',
    sidebarTitle: '.sidebar [class*="title"], .sidebar [class*="name"], [class*="sidebar"] [class*="active"] [class*="title"], [class*="sidebar"] [class*="active"] [class*="name"]',
    firstUserMsg: '[class*="user-message"]:first-child, [class*="user Msg"]:first-child, [role="user"]:first-child'
  },
  findAnswerContainer(actionBar) {
    let ancestor = actionBar;
    for (let i = 0; i < 6; i++) {
      ancestor = ancestor.parentElement;
      if (!ancestor) return null;
      for (const sel of this.selectors.answerContent) {
        const el = ancestor.querySelector(sel);
        if (el) return el;
      }
      const hasAnswerContent = ancestor.querySelector("p, h1, h2, h3, pre, ul, ol");
      const hasActionBar = ancestor.querySelector(this.selectors.actionBar);
      if (hasAnswerContent && hasActionBar) {
        const clone = ancestor.cloneNode(true);
        clone.querySelectorAll(this.selectors.actionBar + ', .obsidian-save-btn, [class*="action-bar"], [class*="message-footer"]').forEach((el) => el.remove());
        return clone;
      }
    }
    return null;
  },
  extractQuestionTitle() {
    const input = document.querySelector(this.selectors.questionInput);
    if (input && input.value.trim()) {
      return input.value.trim().substring(0, 50);
    }
    const titleEl = document.querySelector(this.selectors.chatTitle);
    if (titleEl) {
      const t = titleEl.textContent.trim();
      if (t && t.length > 2) return t.substring(0, 50);
    }
    const sidebarChat = document.querySelector(this.selectors.activeSidebarChat);
    if (sidebarChat) {
      const t = sidebarChat.textContent.trim();
      if (t && t.length > 2) return t.substring(0, 50);
    }
    const sidebarTitle = document.querySelector(this.selectors.sidebarTitle);
    if (sidebarTitle) {
      const t = sidebarTitle.textContent.trim();
      if (t && t.length > 2) return t.substring(0, 50);
    }
    const pageTitle = document.querySelector("title");
    if (pageTitle) {
      const t = pageTitle.textContent.trim().split("-")[0].trim();
      if (t && t.length > 2 && t.length < 60) return t.substring(0, 50);
    }
    const firstUserMsg = document.querySelector(this.selectors.firstUserMsg);
    if (firstUserMsg) {
      return firstUserMsg.textContent.trim().substring(0, 50);
    }
    return this.fallbackTitle + "_" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  }
};

// src/adapters/kimi.ts
var kimiAdapter = {
  name: "kimi",
  savePath: "Inbox/kimi",
  logPrefix: "[Kimi to Obsidian]",
  fallbackTitle: "Kimi\u56DE\u7B54",
  matchUrl(hostname) {
    return hostname.includes("kimi.com") || hostname.includes("kimi.moonshot.cn");
  },
  selectors: {
    actionBar: ".segment-assistant-actions-content",
    answerContent: [
      ".markdown-container"
    ],
    questionInput: "textarea",
    chatTitle: '[class*="chat-title"], [class*="conversation-title"]',
    activeSidebarChat: '[class*="chat-list"] [class*="active"], [class*="conversation-list"] [class*="active"]',
    sidebarTitle: '[class*="sidebar"] [class*="active"] [class*="title"], [class*="sidebar"] [class*="active"] [class*="name"]',
    firstUserMsg: ".user-content"
  },
  findAnswerContainer(actionBar) {
    let ancestor = actionBar;
    for (let i = 0; i < 6; i++) {
      ancestor = ancestor.parentElement;
      if (!ancestor) return null;
      for (const sel of this.selectors.answerContent) {
        const el = ancestor.querySelector(sel);
        if (el) return el;
      }
    }
    return null;
  },
  extractQuestionTitle() {
    const input = document.querySelector(this.selectors.questionInput);
    if (input && input.value.trim()) {
      return input.value.trim().substring(0, 50);
    }
    const titleEl = document.querySelector(this.selectors.chatTitle);
    if (titleEl) {
      const t = titleEl.textContent.trim();
      if (t && t.length > 2) return t.substring(0, 50);
    }
    const sidebarChat = document.querySelector(this.selectors.activeSidebarChat);
    if (sidebarChat) {
      const t = sidebarChat.textContent.trim();
      if (t && t.length > 2) return t.substring(0, 50);
    }
    const sidebarTitle = document.querySelector(this.selectors.sidebarTitle);
    if (sidebarTitle) {
      const t = sidebarTitle.textContent.trim();
      if (t && t.length > 2) return t.substring(0, 50);
    }
    const pageTitle = document.querySelector("title");
    if (pageTitle) {
      const t = pageTitle.textContent.trim().split("-")[0].trim();
      if (t && t.length > 2 && t.length < 60) return t.substring(0, 50);
    }
    const firstUserMsg = document.querySelector(this.selectors.firstUserMsg);
    if (firstUserMsg) {
      return firstUserMsg.textContent.trim().substring(0, 50);
    }
    return this.fallbackTitle + "_" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  }
};

// src/adapters/index.ts
var adapters = [doubaoAdapter, kimiAdapter];

// src/core/config.ts
var CONFIG = {
  apiKey: "e648dc3391038dd7caa51ef9c612264a575fbb73fa0b805e58ebb46a0806f577",
  apiBaseUrl: "http://127.0.0.1:27123",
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

// src/core/ui.ts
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
function injectSaveButton(actionBar, adapter2, handleSaveClick) {
  if (hasSaveButton(actionBar)) {
    return;
  }
  const saveBtn = createSaveButton();
  actionBar.appendChild(saveBtn);
  saveBtn.addEventListener("click", function(e) {
    e.preventDefault();
    e.stopPropagation();
    handleSaveClick(saveBtn, adapter2);
  });
}

// src/core/extractor.ts
function findAnswerContainer(actionBar, adapter2) {
  return adapter2.findAnswerContainer(actionBar);
}
function extractQuestionTitle(adapter2) {
  return adapter2.extractQuestionTitle();
}

// src/core/converter.ts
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
    const el = node;
    const tag = el.tagName.toLowerCase();
    const copyText = el.getAttribute && el.getAttribute("copy-text");
    if (copyText !== null) {
      let cleaned = copyText.replace(/\\\((.*?)\\\)/, "$1").replace(/\\\[\s*(.*?)\s*\\\]/g, "$1").replace(/\$\$(.*?)\$\$/g, "$1").replace(/\$(.*?)\$/g, "$1").replace(/\\text\s*\{([^}]*)\}/g, "$1").replace(/\\mathbf\s*\{([^}]*)\}/g, "$1").replace(/\\mathit\s*\{([^}]*)\}/g, "$1").replace(/\\emph\s*\{([^}]*)\}/g, "$1").replace(/\\textit\s*\{([^}]*)\}/g, "$1").replace(/\\textbf\s*\{([^}]*)\}/g, "$1").replace(/\\texttt\s*\{([^}]*)\}/g, "$1").replace(/\\[a-zA-Z]+\s*\{[^}]*\}/g, "").replace(/\\[,;:\!]/g, "").replace(/\\ /g, " ").replace(/\\quad/g, " ").replace(/\\qquad/g, "  ");
      result += cleaned;
      return;
    }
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
        const preChildren = el.children;
        let hasDirectCodeChild = false;
        let codeEl = null;
        for (const child of preChildren) {
          if (child.tagName.toLowerCase() === "code") {
            hasDirectCodeChild = true;
            codeEl = child;
            break;
          }
        }
        if (hasDirectCodeChild && codeEl) {
          const codeText = codeEl.textContent || "";
          const preCode = codeEl;
          let lang = "";
          if (preCode.className) {
            const match = preCode.className.match(/language-(\w+)/);
            if (match) lang = match[1];
          }
          result += "\n```" + lang + "\n" + codeText + "\n```\n\n";
          break;
        }
        node.childNodes.forEach(walk);
        break;
      case "div": {
        const divClass = el.className || "";
        if (divClass && /\bcode[-_]?block|\bcode[-_]?area|\bcustom[-_]?code|\bsegment[-_]?code/i.test(divClass)) {
          const preInDiv = el.querySelector("pre");
          if (preInDiv) {
            walk(preInDiv);
            result += "\n\n";
            break;
          }
        }
        if (divClass && /\bmarkdown[-_]?table|\btable[-_]?wrapper/i.test(divClass)) {
          const tableInDiv = el.querySelector("table");
          if (tableInDiv) {
            walk(tableInDiv);
            result += "\n\n";
            break;
          }
        }
        node.childNodes.forEach(walk);
        result += "\n\n";
        break;
      }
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
      case "table": {
        const rows = [];
        const trs = node.querySelectorAll("tr");
        trs.forEach((tr) => {
          const cells = tr.querySelectorAll("th, td");
          const rowText = "| " + Array.from(cells).map((cell) => {
            let text = "";
            cell.childNodes.forEach((child) => {
              if (child.nodeType === Node.TEXT_NODE) {
                text += child.textContent;
              } else if (child.nodeType === Node.ELEMENT_NODE) {
                const childEl = child;
                const childTag = childEl.tagName.toLowerCase();
                if (childTag === "strong" || childTag === "b") {
                  text += "**" + child.textContent + "**";
                } else if (childTag === "em" || childTag === "i") {
                  text += "*" + child.textContent + "*";
                } else if (childTag === "code") {
                  text += "`" + child.textContent + "`";
                } else {
                  text += child.textContent;
                }
              }
            });
            return text.trim().replace(/\s+/g, " ");
          }).join(" | ") + " |";
          rows.push(rowText);
        });
        if (rows.length > 0) {
          const colCount = rows[0].split("|").length - 2;
          const separator = "| " + "--- | ".repeat(colCount - 1) + "--- |";
          result += "\n" + rows[0] + "\n" + separator + "\n";
          if (rows.length > 1) {
            result += rows.slice(1).join("\n") + "\n";
          }
          result += "\n";
        }
        break;
      }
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

// src/core/filename.ts
function sanitizeFilename(filename) {
  let cleaned = filename.replace(/[\\/:*?"<>|]/g, "-");
  cleaned = cleaned.replace(/\s+/g, "_");
  if (cleaned.length > 100) {
    cleaned = cleaned.substring(0, 100);
  }
  return cleaned;
}

// src/core/saver.ts
function saveToObsidian(content, filename, adapter2) {
  return new Promise((resolve, reject) => {
    const path = adapter2.savePath + "/" + filename + ".md";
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

// src/core/main.ts
function detectAdapter() {
  const hostname = location.hostname;
  for (const adapter2 of adapters) {
    if (adapter2.matchUrl(hostname)) return adapter2;
  }
  return null;
}
var adapter = detectAdapter();
if (!adapter) {
}
if (adapter) {
  let handleSaveClick = function(btn, adapter2) {
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = CONFIG.buttonTextSaving;
    btn.className = "obsidian-save-btn saving";
    try {
      const actionBar = btn.closest(adapter2.selectors.actionBar);
      if (!actionBar) throw new Error("\u672A\u627E\u5230\u64CD\u4F5C\u680F");
      const answerContainer = findAnswerContainer(actionBar, adapter2);
      console.log(adapter2.logPrefix, "answerContainer:", answerContainer ? answerContainer.className : "null");
      console.log(adapter2.logPrefix, "innerHTML length:", answerContainer ? answerContainer.innerHTML.length : 0);
      console.log(adapter2.logPrefix, "innerText:", answerContainer ? answerContainer.innerText.substring(0, 100) : "null");
      if (!answerContainer) throw new Error("\u672A\u627E\u5230\u56DE\u7B54\u5185\u5BB9");
      const questionTitle = extractQuestionTitle(adapter2);
      const filename = sanitizeFilename(questionTitle);
      const content = htmlToMarkdown(answerContainer.innerHTML);
      console.log(adapter2.logPrefix, "markdown length:", content.length);
      console.log(adapter2.logPrefix, "markdown preview:", content.substring(0, 200));
      const pad = (n) => n.toString().padStart(2, "0");
      const now = /* @__PURE__ */ new Date();
      const ts = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
      const finalFilename = ts + "-\u3010" + filename + "\u3011";
      saveToObsidian(content, finalFilename, adapter2).then(function() {
        btn.textContent = CONFIG.buttonTextSaved;
        btn.className = "obsidian-save-btn saved";
        setTimeout(function() {
          btn.disabled = false;
          btn.textContent = CONFIG.buttonText;
          btn.className = "obsidian-save-btn";
        }, 2e3);
      }).catch(function(error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        btn.textContent = CONFIG.buttonTextFailed;
        btn.className = "obsidian-save-btn failed";
        btn.title = errorMsg;
        console.error(adapter2.logPrefix, "\u4FDD\u5B58\u5931\u8D25:", error);
        setTimeout(function() {
          btn.disabled = false;
          btn.textContent = CONFIG.buttonText;
          btn.className = "obsidian-save-btn";
          btn.title = "";
        }, 3e3);
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      btn.textContent = CONFIG.buttonTextFailed;
      btn.className = "obsidian-save-btn failed";
      btn.title = errorMsg;
      console.error(adapter2.logPrefix, "\u4FDD\u5B58\u5931\u8D25:", error);
      setTimeout(function() {
        btn.disabled = false;
        btn.textContent = CONFIG.buttonText;
        btn.className = "obsidian-save-btn";
        btn.title = "";
      }, 3e3);
    }
  }, observeAndInject = function() {
    const observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
          if (node.nodeType !== 1) return;
          const nodeEl = node;
          if (nodeEl.matches && nodeEl.matches(adapter.selectors.actionBar)) {
            injectSaveButton(nodeEl, adapter, handleSaveClick);
          }
          if (nodeEl.querySelectorAll) {
            const actionBars = nodeEl.querySelectorAll(adapter.selectors.actionBar);
            actionBars.forEach(function(bar) {
              injectSaveButton(bar, adapter, handleSaveClick);
            });
          }
        });
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    document.querySelectorAll(adapter.selectors.actionBar).forEach(function(bar) {
      injectSaveButton(bar, adapter, handleSaveClick);
    });
  };
  handleSaveClick2 = handleSaveClick, observeAndInject2 = observeAndInject;
  initConfig();
  const styleSheet = document.createElement("style");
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
            console.warn(adapter.logPrefix, "API\u8FDE\u63A5\u5F02\u5E38");
          }
        },
        onerror: function() {
          console.warn(adapter.logPrefix, "\u65E0\u6CD5\u8FDE\u63A5\u5230Obsidian");
        }
      });
    }
  }, 5e3);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeAndInject);
  } else {
    observeAndInject();
  }
}
var handleSaveClick2;
var observeAndInject2;

})();
