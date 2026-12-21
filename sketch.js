Papa.parse('data.csv', {
  download: true,
  header: true,
  skipEmptyLines: true,
  transformHeader: header => header.replace(/^\uFEFF/, '').trim(),
  complete: function(results) {
    console.log("running");
    console.log(results.data);
    const tbody = document.querySelector('#dataTable tbody');

    results.data.forEach(row => {

      const tr = document.createElement('tr');

      tr.innerHTML = `
        <td>${row.Player}</td>
        <td>${row.Year}</td>
        <td>${row.Position}</td>
        <td>${row.Total_Fee_EUR_Millions}</td>
        <td>${row.To_Club}</td>
        <td>${row.To_League}</td>
      `;

      tbody.appendChild(tr);
    });

    const stat = document.querySelector('#stat');
    const decade = document.querySelector('#decade');
    const chartCanvas = document.querySelector('#myChart');
    let myChart;

    const drawChart = rows => {

      // add up the money for each league
      const leagueTotals = {};

      rows.forEach(row => {
        const league = (row.To_League || '').trim();
        const fee = Number(row.Total_Fee_EUR_Millions);
        if (!league || isNaN(fee)) return;
        if (!leagueTotals[league]) leagueTotals[league] = 0;
        leagueTotals[league] += fee;
      });

      // draw the chart
      if (myChart) myChart.destroy();

      myChart = new Chart(chartCanvas, {
        type: 'bar',
        data: {
          labels: Object.keys(leagueTotals),
          datasets: [{
            label: 'Total fees paid (EUR millions)',
            data: Object.values(leagueTotals)
          }]
        }
      });

      // work out how concentrated the money is
      const clubTotals = {};
      let total = 0;

      rows.forEach(row => {
        const club = (row.To_Club || '').trim();
        const fee = Number(row.Total_Fee_EUR_Millions);
        if (!club) return;
        if (isNaN(fee)) {
          console.log('Check this row:', row);
          return;
        }
        if (!clubTotals[club]) clubTotals[club] = 0;
        clubTotals[club] += fee;
        total += fee;
      });

      if (total === 0) {
        stat.textContent = 'No transfers in this period.';
        return;
      }

      const amounts = Object.values(clubTotals).sort((a, b) => b - a);
      const top5 = amounts.slice(0, 5).reduce((sum, n) => sum + n, 0);
      const share = Math.round(top5 / total * 100);

      stat.textContent = `The top 5 buying clubs account for ${share}% of the money in this table.`;
    };

    // draw it once using all the data
    drawChart(results.data);

    // redraw when the dropdown changes
    decade.addEventListener('change', () => {
      const chosen = decade.value;

      const filtered = results.data.filter(row => {
        if (chosen === 'all') return true;
        return Number(row.Year) >= Number(chosen) && Number(row.Year) < Number(chosen) + 10;
      });

      // hide or show the table rows already on the page
      document.querySelectorAll('#dataTable tbody tr').forEach(tr => {
        const year = Number(tr.children[1].textContent);
        const show = chosen === 'all' || (year >= Number(chosen) && year < Number(chosen) + 10);
        tr.style.display = show ? '' : 'none';
      });

      drawChart(filtered);
    });
  },

  error: function(err) {
    console.error("FAILED");
    console.error(err);
  }
});
