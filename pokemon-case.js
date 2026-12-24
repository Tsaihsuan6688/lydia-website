/* All operating inputs are illustrative. Currency calculations use cents. */
(function () {
  "use strict";

  const quantities = [500, 600, 700, 800, 900, 1000];
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const number = new Intl.NumberFormat("en-US");

  function calculate(quantity, demand, cost, recovery) {
    const sales = Math.min(quantity, demand);
    const leftover = quantity - sales;
    const purchaseCents = quantity * Math.round(cost * 100);
    const contributionCents = sales * 6999 + leftover * Math.round(recovery * 100) - purchaseCents;

    return {
      quantity,
      sales,
      leftover,
      unmet: demand - sales,
      purchase: purchaseCents / 100,
      contribution: contributionCents / 100
    };
  }

  // Keep the model available for cross-checks against the downloadable CSVs.
  window.EeveeModel = { calculate };
  if (typeof document === "undefined") return;

  const fields = ["demand", "cost", "recovery", "quantity"].map(id => document.getElementById(id));
  const bars = document.getElementById("bars");
  const table = document.querySelector("#results tbody");

  function renderBars(rows, quantity) {
    // Use a common zero line so a loss extends left and a gain extends right.
    const contributions = rows.map(row => row.contribution);
    const minimum = Math.min(0, ...contributions);
    const maximum = Math.max(0, ...contributions);
    const range = maximum - minimum || 1;
    const zero = -minimum / range * 100;

    bars.style.setProperty("--zero", `${zero}%`);
    bars.innerHTML = rows.map(row => {
      const width = Math.abs(row.contribution) / range * 100;
      const sign = row.contribution < 0 ? " negative" : "";
      const selected = row.quantity === quantity ? " selected" : "";
      return `
        <div class="bar-row${selected}">
          <span>${number.format(row.quantity)}</span>
          <div class="bar-track">
            <div class="bar-fill${sign}" style="width: ${width}%"></div>
          </div>
          <span class="bar-value">${dollars.format(row.contribution)}</span>
        </div>`;
    }).join("");

    const descriptions = rows.map(row => `${row.quantity} units: ${dollars.format(row.contribution)}`);
    bars.setAttribute("aria-label", descriptions.join("; "));
  }

  function render() {
    const [demand, cost, recovery, quantity] = fields.map(field => Number(field.value));
    const rows = quantities.map(q => calculate(q, demand, cost, recovery));
    const chosen = rows.find(row => row.quantity === quantity);

    document.getElementById("cost-label").textContent = "USD " + cost.toFixed(2);
    document.getElementById("scenario-label").textContent =
      `Demand ${number.format(demand)} units · cost ${dollars.format(cost)} · ` +
      `recovery ${dollars.format(recovery)} · inspecting ${number.format(quantity)} units`;

    const cards = [
      ["Model contribution", dollars.format(chosen.contribution)],
      ["Purchase commitment", dollars.format(chosen.purchase)],
      ["Leftover units", number.format(chosen.leftover)],
      ["Unmet demand", number.format(chosen.unmet)]
    ];
    document.getElementById("kpis").innerHTML = cards.map(([label, value]) =>
      `<div class="kpi"><span>${label}</span><strong>${value}</strong></div>`
    ).join("");

    renderBars(rows, quantity);
    table.innerHTML = rows.map(row => `
      <tr class="${row.quantity === quantity ? "selected" : ""}">
        <th scope="row">${number.format(row.quantity)}</th>
        <td>${number.format(row.sales)}</td>
        <td>${number.format(row.leftover)}</td>
        <td>${number.format(row.unmet)}</td>
        <td>${dollars.format(row.purchase)}</td>
        <td>${dollars.format(row.contribution)}</td>
      </tr>`
    ).join("");

    // The comparison always uses 600 and 900 units, independent of the inspected row.
    const delta = calculate(900, demand, cost, recovery).contribution
      - calculate(600, demand, cost, recovery).contribution;
    const change = delta > 0 ? "increases" : delta < 0 ? "decreases" : "changes";
    document.getElementById("insight").textContent =
      `Under these assumptions, buying 900 instead of 600 units commits ` +
      `${dollars.format(300 * cost)} more to purchasing. Model contribution ` +
      `${change} by ${dollars.format(Math.abs(delta))}.`;
  }

  fields.forEach(field => field.addEventListener("input", render));
  document.getElementById("reset").addEventListener("click", () => {
    document.querySelector(".controls").reset();
    render();
  });
  render();
}());
