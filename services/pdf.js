/**
 * Service to handle client-side PDF document loading, text extraction, and rendering.
 */
export class PdfService {
  constructor() {
    this.pdfDoc = null;
    this.pagesText = [];
    this.currentZoom = 1.0;
  }

  /**
   * Loads a PDF document from an ArrayBuffer, Uint8Array, or URL.
   * @param {ArrayBuffer|Uint8Array|string} data 
   * @returns {Promise<any>} The loaded PDFJS Document object
   */
  async loadDocument(data) {
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib) {
      throw new Error("PDF.js library is not loaded on the window object.");
    }
    
    // Set the global worker source
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    let loadingTask;
    if (typeof data === 'string') {
      loadingTask = pdfjsLib.getDocument(data);
    } else {
      // Create a copy of the buffer data to prevent detachment by PDF.js Web Worker transfer
      let dataCopy;
      if (ArrayBuffer.isView(data)) {
        dataCopy = new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
      } else if (data instanceof ArrayBuffer) {
        dataCopy = data.slice(0);
      } else {
        dataCopy = data;
      }
      loadingTask = pdfjsLib.getDocument({ data: dataCopy });
    }
    
    this.pdfDoc = await loadingTask.promise;
    this.pagesText = await this.extractText();
    return this.pdfDoc;
  }

  /**
   * Extracts text from every page of the loaded PDF.
   * @returns {Promise<Array<{pageNum: number, text: string}>>}
   */
  async extractText() {
    if (!this.pdfDoc) return [];
    
    const extracted = [];
    for (let i = 1; i <= this.pdfDoc.numPages; i++) {
      try {
        const page = await this.pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale: 1.0 });
        const pageHeight = viewport.height;
        const textContent = await page.getTextContent();
        
        // Group items by Y coordinates, using a threshold to handle slight vertical offsets (superscripts, subscripts, etc.)
        const rows = [];
        const Y_THRESHOLD = 8; // Group items within 8px vertically into the same line row
        
        for (const item of textContent.items) {
          if (!item.str || item.str.trim() === '') continue;
          
          const ty = item.transform[5];
          
          // Filter out running headers (top 7%) and footers (bottom 7%) to keep only clean body content
          if (ty > pageHeight * 0.93 || ty < pageHeight * 0.07) {
            continue;
          }
          
          // Find if there is an existing row within the vertical threshold
          let foundRow = rows.find(r => Math.abs(r.y - ty) <= Y_THRESHOLD);
          
          if (foundRow) {
            foundRow.items.push(item);
            // Update row center Y coordinate dynamically
            foundRow.y = foundRow.items.reduce((sum, it) => sum + it.transform[5], 0) / foundRow.items.length;
          } else {
            rows.push({
              y: ty,
              items: [item]
            });
          }
        }
        
        // Sort rows descending (top of the page first)
        rows.sort((a, b) => b.y - a.y);
        
        const lines = [];
        for (const row of rows) {
          // Sort items in the row horizontally (left to right)
          row.items.sort((a, b) => a.transform[4] - b.transform[4]);
          
          // Identify baseline Y and font height of the row to detect superscripts and subscripts
          const tallestItem = row.items.reduce((max, it) => (it.height || 0) > (max.height || 0) ? it : max, row.items[0]);
          const baselineY = tallestItem.transform[5];
          const fontHeight = tallestItem.height || 10;
          const shiftThreshold = fontHeight * 0.15; // 15% of height as threshold
          
          let rowText = '';
          for (let j = 0; j < row.items.length; j++) {
            const item = row.items[j];
            const itemTy = item.transform[5];
            let itemStr = item.str;
            
            // Detect if item is superscript or subscript
            if (itemTy - baselineY > shiftThreshold) {
              // Superscript: prepend '^'
              itemStr = '^' + itemStr;
            } else if (baselineY - itemTy > shiftThreshold) {
              // Subscript: prepend '_'
              itemStr = '_' + itemStr;
            }
            
            if (j > 0) {
              const prevItem = row.items[j - 1];
              const prevEnd = prevItem.transform[4] + (prevItem.width || 0);
              const gap = item.transform[4] - prevEnd;
              
              // If there's a significant visual gap, insert space
              if (gap > 3 && !rowText.endsWith(' ') && !itemStr.startsWith(' ')) {
                rowText += ' ';
              }
            }
            rowText += itemStr;
          }
          lines.push(rowText);
        }
        
        const pageText = lines.join('\n');
        
        extracted.push({
          pageNum: i,
          text: pageText.trim()
        });
      } catch (err) {
        console.error(`Error extracting text from page ${i}:`, err);
        extracted.push({
          pageNum: i,
          text: `[Error extracting page content: ${err.message}]`
        });
      }
    }
    return extracted;
  }

  /**
   * Renders a specific page onto a canvas.
   * @param {number} pageNum 1-indexed page number
   * @param {HTMLCanvasElement} canvas 
   * @param {number} zoom Scale factor (e.g. 1.0, 1.5)
   */
  async renderPage(pageNum, canvas, zoom = 1.0) {
    if (!this.pdfDoc) {
      throw new Error("No PDF document is currently loaded.");
    }
    
    if (pageNum < 1 || pageNum > this.pdfDoc.numPages) {
      throw new Error(`Invalid page number ${pageNum}. Max pages is ${this.pdfDoc.numPages}`);
    }

    this.currentZoom = zoom;
    const page = await this.pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: zoom });
    
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    const renderContext = {
      canvasContext: context,
      viewport: viewport
    };
    
    await page.render(renderContext).promise;
  }

  /**
   * Helper to perform simple search queries inside the extracted page text.
   * @param {string} query 
   * @returns {Array<{pageNum: number, matches: number, preview: string}>}
   */
  searchText(query) {
    if (!query || this.pagesText.length === 0) return [];
    
    const results = [];
    const lowerQuery = query.toLowerCase();
    
    for (const item of this.pagesText) {
      const lowerText = item.text.toLowerCase();
      if (lowerText.includes(lowerQuery)) {
        // Find index for context snippet
        const index = lowerText.indexOf(lowerQuery);
        const start = Math.max(0, index - 40);
        const end = Math.min(item.text.length, index + query.length + 60);
        const snippet = "..." + item.text.substring(start, end).replace(/\n/g, ' ') + "...";
        
        // Count total occurrences on this page
        const regex = new RegExp(query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'), 'gi');
        const count = (item.text.match(regex) || []).length;
        
        results.push({
          pageNum: item.pageNum,
          matches: count,
          preview: snippet
        });
      }
    }
    return results;
  }

  getPagesText() {
    return this.pagesText;
  }

  numPages() {
    return this.pdfDoc ? this.pdfDoc.numPages : 0;
  }
}
