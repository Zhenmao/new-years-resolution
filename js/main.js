d3.csv("data/New_Year_Resolutions.csv").then((csv) => {
  ///////////////////////////////////////////////////////////
  //// Data processing //////////////////////////////////////
  ///////////////////////////////////////////////////////////
  const accessors = {
    category: (d) => d.resolution_category,
    content: (d) => d.text,
    date: (d) => d.tweet_date,
    state: (d) => d.tweet_state,
    gender: (d) => d.gender,
    retweets: (d) => d.retweet_count,
  };

  const data = processData(csv, accessors);

  function processData(csv, accessors) {
    const total = csv.length;
    const categoryData = Array.from(
      d3.group(csv, accessors.category),
      ([category, tweets]) => ({
        category,
        tweets,
        count: tweets.length,
        percentage: tweets.length / total,
      }),
    );
    categoryData.sort((a, b) => d3.descending(a.count, b.count));
    return categoryData;
  }

  ///////////////////////////////////////////////////////////
  //// Setup ////////////////////////////////////////////////
  ///////////////////////////////////////////////////////////
  const dotSize = 10; // Fixed, do not change.
  const randomDotPath = randomDotPathGenerator();

  const formatCount = new Intl.NumberFormat("en-US", {}).format;
  const formatPercentage = new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format;

  ///////////////////////////////////////////////////////////
  //// Render ///////////////////////////////////////////////
  ///////////////////////////////////////////////////////////
  const container = d3.select("#chart");

  const category = container
    .append("ul")
    .selectChildren()
    .data(data)
    .join("li");

  const header = category.append("div").attr("class", "header");

  header
    .append("span")
    .attr("class", "title")
    .text((d) => d.category);

  header
    .append("span")
    .attr("class", "count")
    .text((d) => formatCount(d.count));

  header
    .append("span")
    .attr("class", "percentage")
    .text((d) => `(${formatPercentage(d.percentage)})`);

  category
    .append("div")
    .attr("class", "tweets")
    .selectChildren()
    .data((d) => d.tweets)
    .join("svg")
    .attr("class", "tweet")
    .attr("viewBox", [0, 0, dotSize, dotSize])
    .append("path")
    .attr("d", randomDotPath)
    .attr("fill", "var(--color-theme)");

  ///////////////////////////////////////////////////////////
  //// Tooltip //////////////////////////////////////////////
  ///////////////////////////////////////////////////////////
  const tooltip = container.append("div").attr("class", "tooltip");

  container.on("mouseover", overed).on("mouseout", outed);

  let activeTweetEl;

  function overed(event) {
    const tweetEl = event.target.closest(".tweet");
    if (!tweetEl) return;

    activeTweetEl = tweetEl;

    const tweetData = d3
      .select(activeTweetEl)
      .style("anchor-name", "--tooltip-anchor")
      .datum();

    tooltip.html(tooltipContent(tweetData)).classed("is-visible", true);
  }

  function outed(event) {
    const tweetEl = event.target.closest(".tweet");
    if (!tweetEl) return;

    tooltip.classed("is-visible", false);

    d3.select(activeTweetEl).style("anchor-name", null);

    activeTweetEl = null;
  }

  function tooltipContent(d) {
    return /*html*/ `
    <div class="body">
      <div class="eyebrow">${accessors.category(d)}</div>
      <div class="content">${accessors.content(d)}</div>
      <div class="meta">
        <div class="item">
          <svg><use href="#${accessors.gender(d)}"></use></svg>
          <span>${accessors.gender(d)}</span>
        </div>
        <div class="item">
          <svg><use href="#pin"></use></svg>
          <span>${accessors.state(d)}</span>
        </div>
        <div class="item">
          <svg><use href="#calendar"></use></svg>
          <span>${accessors.date(d)}</span>
        </div>
      </div>
    <div>
    `;
  }

  ///////////////////////////////////////////////////////////
  //// Utils ////////////////////////////////////////////////
  ///////////////////////////////////////////////////////////
  function randomDotPathGenerator() {
    const seed = 42;
    const source = d3.randomLcg(seed);
    const randomInt = d3.randomInt.source(source);
    const n = 6;
    // dot size = 10
    const potentialControlPoints = [
      {
        x: 7,
        y: [8, 9],
      },
      {
        x: 3,
        y: [8, 9],
      },
      {
        x: [0, 1, 2],
        y: 5,
      },
      {
        x: 3,
        y: [1, 2],
      },
      {
        x: 7,
        y: [1, 2],
      },
      {
        x: [8, 9, 10],
        y: 5,
      },
    ];

    function randomPoint({ x, y }) {
      return [x, y].map((d) => {
        if (typeof d === "number") return d;
        return d[randomInt(d.length)()];
      });
    }

    return () => {
      const controlPoints = potentialControlPoints.map(randomPoint);
      const endPoints = d3
        .pairs([controlPoints[n - 1], ...controlPoints])
        .map(([[x1, y1], [x2, y2]]) => [(x1 + x2) / 2, (y1 + y2) / 2]);

      const p = d3.path();
      const startPoint = endPoints[0];
      p.moveTo(...startPoint);
      for (let i = 0; i < n; i++) {
        const controlPoint = controlPoints[i];
        const endPoint = endPoints[(i + 1) % n];
        p.quadraticCurveTo(...controlPoint, ...endPoint);
      }
      p.closePath();
      return p.toString();
    };
  }
});
