(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const rowsBody = $("#travelRows");
  const expenseBody = $("#expenseRows");
  const rowTemplate = $("#travelRowTemplate");
  const status = $("#statusMessage");
  const peso = value => "₱" + (Number(value) || 0).toLocaleString("en-PH", {minimumFractionDigits:2, maximumFractionDigits:2});
  const fields = ["transportation", "perDiem", "food", "hotel"];

  function addTravelRow(data = {}) {
    const fragment = rowTemplate.content.cloneNode(true);
    const row = fragment.querySelector("tr");
    row.querySelector(".row-date").value = data.date || "";
    row.querySelector(".row-route").value = data.route || "";
    row.querySelector(".row-departure").value = data.departure || "";
    row.querySelector(".row-arrival").value = data.arrival || "";
    row.querySelector(".row-transport").value = data.transport || "";
    row.querySelectorAll("input").forEach(input => input.addEventListener("input", syncExpenseRows));
    row.querySelector(".remove-row").addEventListener("click", () => {
      if (rowsBody.children.length === 1) {
        row.querySelectorAll("input").forEach(input => input.value = "");
      } else {
        row.remove();
      }
      syncExpenseRows();
    });
    rowsBody.appendChild(fragment);
    syncExpenseRows();
  }

  function travelData() {
    return [...rowsBody.querySelectorAll(".travel-row")].map(row => ({
      date: row.querySelector(".row-date").value,
      route: row.querySelector(".row-route").value.trim(),
      departure: row.querySelector(".row-departure").value,
      arrival: row.querySelector(".row-arrival").value,
      transport: row.querySelector(".row-transport").value.trim()
    }));
  }

  function syncExpenseRows() {
    const previous = [...expenseBody.querySelectorAll("tr")].map(row =>
      Object.fromEntries(fields.map(key => [key, row.querySelector(`[data-expense="${key}"]`)?.value || ""]))
    );
    const data = travelData();
    expenseBody.innerHTML = "";
    data.forEach((item, index) => {
      const tr = document.createElement("tr");
      const label = document.createElement("td");
      label.className = "expense-route";
      label.textContent = [item.date ? formatDate(item.date) : "Date not set", item.route].filter(Boolean).join(" · ");
      tr.appendChild(label);
      fields.forEach(key => {
        const td = document.createElement("td");
        const input = document.createElement("input");
        input.type = "number"; input.min = "0"; input.step = "0.01";
        input.className = "expense-input"; input.dataset.expense = key;
        input.placeholder = "0.00"; input.value = previous[index]?.[key] || "";
        input.setAttribute("aria-label", key + " amount for row " + (index + 1));
        input.addEventListener("input", updateTotals);
        td.appendChild(input); tr.appendChild(td);
      });
      const total = document.createElement("td");
      total.className = "expense-total"; total.textContent = peso(rowTotal(tr));
      tr.appendChild(total);
      expenseBody.appendChild(tr);
    });
    updateTotals();
  }

  function rowTotal(row) {
    return fields.reduce((sum, key) => sum + Math.max(0, Number(row.querySelector(`[data-expense="${key}"]`)?.value || 0)), 0);
  }

  function updateTotals() {
    let grand = 0;
    [...expenseBody.querySelectorAll("tr")].forEach(row => {
      const total = rowTotal(row); grand += total;
      row.querySelector(".expense-total").textContent = peso(total);
    });
    $("#grandTotal").textContent = peso(grand);
  }

  function formatDate(value) {
    if (!value) return "";
    const [y,m,d] = value.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-PH", {year:"numeric", month:"long", day:"numeric"});
  }
  function formatTime(value) {
    if (!value) return "";
    const [h,m] = value.split(":").map(Number);
    const date = new Date(); date.setHours(h,m,0,0);
    return date.toLocaleTimeString("en-PH", {hour:"2-digit", minute:"2-digit"});
  }
  function getValue(id) { return $("#" + id).value.trim(); }
  function amountFor(index, key) {
    const row = expenseBody.children[index];
    return Math.max(0, Number(row?.querySelector(`[data-expense="${key}"]`)?.value || 0));
  }
  function validate() {
    if (!$("#itineraryForm").reportValidity()) return false;
    const data = travelData();
    if (!data.length || data.some(item => !item.date || !item.route)) {
      status.textContent = "Please provide a date and route for every travel row.";
      return false;
    }
    if (!window.jspdf?.jsPDF) {
      status.textContent = "The PDF library could not load. Check your internet connection and refresh the page.";
      return false;
    }
    status.textContent = "";
    return true;
  }

  function generatePdf() {
    if (!validate()) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({orientation:"portrait", unit:"mm", format:"a4"});
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 9;
    const usableWidth = pageWidth - margin * 2;
    const header = new Image();
    header.src = "assets/pafcpic-header.png";
    header.onload = () => buildPdf(doc, header, usableWidth, margin, pageHeight);
    header.onerror = () => {
      status.textContent = "The organization header image could not be loaded. Make sure the assets folder is uploaded with the website.";
    };
  }

  function buildPdf(doc, header, usableWidth, margin, pageHeight) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const headerHeight = usableWidth * (header.naturalHeight / header.naturalWidth);
    doc.addImage(header, "PNG", margin, 7, usableWidth, headerHeight);
    let y = 7 + headerHeight + 7;

    doc.setFont("times", "bold"); doc.setFontSize(12);
    doc.text("ITINERARY OF TRAVEL", pageWidth/2, y, {align:"center"});
    doc.setLineWidth(0.35);
    const titleWidth = doc.getTextWidth("ITINERARY OF TRAVEL");
    doc.line((pageWidth-titleWidth)/2, y+1, (pageWidth+titleWidth)/2, y+1);
    y += 10;

    const documentDate = formatDate(getValue("documentDate"));
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    doc.text(documentDate, pageWidth-margin, y, {align:"right"});
    y += 6;

    const info = [
      ["Name:", getValue("travelerName")],
      ["Position:", getValue("position")],
      ["Official Station:", getValue("officialStation")],
      ["Purpose Travel:", getValue("purpose")]
    ];
    doc.setFontSize(8.5);
    info.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold"); doc.text(label, margin, y);
      doc.setFont("helvetica", "normal");
      const x = margin + 24;
      const maxWidth = usableWidth - 24;
      const lines = doc.splitTextToSize(value, maxWidth);
      doc.text(lines, x, y);
      const lineY = y + (lines.length - 1) * 4.1 + 1;
      doc.setLineWidth(0.18); doc.line(x, lineY, pageWidth-margin, lineY);
      y += Math.max(6.3, lines.length * 4.1 + 2);
    });
    y += 2;

    const movements = travelData();
    const body = movements.map((item, index) => [
      formatDate(item.date), item.route, formatTime(item.departure), formatTime(item.arrival),
      item.transport, amountFor(index,"transportation").toFixed(2),
      amountFor(index,"perDiem").toFixed(2), amountFor(index,"food").toFixed(2),
      amountFor(index,"hotel").toFixed(2),
      fields.reduce((sum,key)=>sum+amountFor(index,key),0).toFixed(2)
    ]);
    const totals = fields.map(key => movements.reduce((sum,_,index)=>sum+amountFor(index,key),0));
    const grandTotal = totals.reduce((a,b)=>a+b,0);

    doc.autoTable({
      startY:y,
      margin:{left:margin,right:margin,top:12,bottom:12},
      head:[
        [
          {content:"DATE",rowSpan:2,styles:{valign:"middle"}},
          {content:"PLACES TO VISIT",rowSpan:2,styles:{valign:"middle"}},
          {content:"TIME",colSpan:2},
          {content:"MEANS OF\\nTRANSPORTATION",rowSpan:2,styles:{valign:"middle"}},
          {content:"ALLOWABLE EXPENSES",colSpan:5}
        ],
        ["DEPARTURE","ARRIVAL","TRANSPORTATION","PER DIEM","FOOD ALLOWANCE","HOTEL ACCOM.","TOTAL AMOUNT"]
      ],
      body,
      foot:[[
        {content:"TOTAL",colSpan:5,styles:{halign:"right",fontStyle:"bold"}},
        ...totals.map(value=>peso(value).replace("₱","")),
        {content:peso(grandTotal).replace("₱",""),styles:{fontStyle:"bold"}}
      ]],
      theme:"grid",
      styles:{font:"helvetica",fontSize:6.4,cellPadding:1.35,lineColor:[20,20,20],lineWidth:0.25,textColor:[20,20,20],overflow:"linebreak",valign:"middle"},
      headStyles:{fillColor:[255,255,255],textColor:[0,0,0],fontStyle:"bold",halign:"center",fontSize:6.2,lineWidth:0.45},
      footStyles:{fillColor:[255,255,255],textColor:[0,0,0],lineWidth:0.4},
      columnStyles:{
        0:{cellWidth:21},1:{cellWidth:35},2:{cellWidth:14},3:{cellWidth:14},4:{cellWidth:23},
        5:{cellWidth:17,halign:"right"},6:{cellWidth:14,halign:"right"},7:{cellWidth:16,halign:"right"},8:{cellWidth:17,halign:"right"},9:{cellWidth:18,halign:"right"}
      },
      didParseCell:data=>{
        if(data.section==="body" && data.column.index>=5) data.cell.styles.halign="right";
      }
    });

    let endY = doc.lastAutoTable.finalY + 9;
    if (endY > pageHeight - 67) { doc.addPage(); endY = 18; }
    doc.setFont("helvetica","bold"); doc.setFontSize(9);
    doc.text("TOTAL", pageWidth-70, endY);
    doc.text("P", pageWidth-39, endY);
    doc.text(peso(grandTotal).replace("₱",""), pageWidth-margin, endY, {align:"right"});
    endY += 8;
    doc.setLineWidth(0.35); doc.line(margin,endY,pageWidth-margin,endY);
    endY += 6;

    const certification = "I CERTIFY THAT: (1) I have received the foregoing itinerary; (2) The travel is necessary; (3) The period covered is reasonable; (4) The expenses claimed.";
    doc.setFont("helvetica","normal"); doc.setFontSize(7.4);
    const certLines = doc.splitTextToSize(certification, 82);
    doc.text(certLines, margin, endY);
    const signatureTop = endY + 3;
    const rightX = pageWidth - margin - 66;

    doc.setFont("helvetica","bold"); doc.setFontSize(8.5);
    doc.text("Prepared by:", rightX, signatureTop);
    doc.setLineWidth(0.25); doc.line(rightX,signatureTop+15,rightX+56,signatureTop+15);
    doc.setFontSize(8); doc.text(getValue("preparedBy"),rightX+28,signatureTop+19,{align:"center"});
    doc.setFont("helvetica","italic"); doc.setFontSize(7);
    doc.text("Prepared by",rightX+28,signatureTop+23,{align:"center"});

    const approvedY = signatureTop + 34;
    doc.setFont("helvetica","bold"); doc.setFontSize(8.5);
    doc.text("APPROVED:",rightX,approvedY);
    doc.setLineWidth(0.25); doc.line(rightX,approvedY+15,rightX+56,approvedY+15);
    doc.setFontSize(8); doc.text("BGen Fernando S Zabat (Ret)",rightX+28,approvedY+19,{align:"center"});
    doc.setFont("helvetica","italic"); doc.setFontSize(7);
    doc.text("President",rightX+28,approvedY+23,{align:"center"});

    const travelerY = Math.max(endY+40, approvedY+31);
    if (travelerY > pageHeight-18) {
      doc.addPage();
      drawTravelerSignature(doc, margin, 35, getValue("signatureName"));
    } else {
      drawTravelerSignature(doc, margin, travelerY, getValue("signatureName"));
    }

    const safeName = (getValue("travelerName") || "itinerary").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"").toLowerCase();
    doc.save(`itinerary-of-travel-${safeName || "document"}.pdf`);
    status.textContent = "Your PDF has been generated and downloaded.";
  }

  function drawTravelerSignature(doc, x, y, name) {
    doc.setFont("helvetica","bold"); doc.setFontSize(8);
    doc.text(name.toUpperCase(), x+28, y, {align:"center"});
    doc.setLineWidth(0.25); doc.line(x+5,y+5,x+51,y+5);
    doc.setFont("helvetica","italic"); doc.setFontSize(7);
    doc.text("Signature of Traveler",x+28,y+9,{align:"center"});
  }

  $("#addRow").addEventListener("click", () => addTravelRow());
  $("#generatePdf").addEventListener("click", generatePdf);
  $("#documentDate").value = new Date().toLocaleDateString("en-CA");
  addTravelRow();
})();