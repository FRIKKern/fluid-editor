// Original illustration for the image block, drawn on a 150 × 132 stitch grid.
// A resize opens the crop around the lighthouse, keeping its proportions.
export function lofoten() {
  const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
  const pine = (x, y, h) => {
    let d = `M${x} ${y - h}v${h}h2v-${h}z`;
    for (let i = 2; i < h - 1; i++) {
      const r = Math.ceil(i / 5) + i % 3 - 1;
      d += `M${x - r} ${y - h + i}h${2 * r + 2}v1h-${2 * r + 2}z`;
    }
    return d;
  };
  // Walk each ridge in whole stitches. The faces pointing west catch the low sun.
  function ridge(base, points, shade, sun) {
    const faces = ['', ''];
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [end, top] = points[i];
      for (let j = x; j < end; j++) {
        const h = Math.round(y + (top - y) * (j - x) / (end - x));
        faces[Number(top < y)] += `M${j} ${base}V${h}h1V${base}z`;
      }
    }
    return path(shade, faces[0]) + path(sun, faces[1]);
  }

  const sky = `<linearGradient id="dusk" x2="0" y2="1">
    <stop stop-color="#485878"/><stop offset=".43" stop-color="#cc8a89"/>
    <stop offset=".77" stop-color="#ffbf8e"/><stop offset="1" stop-color="#ffe2ac"/>
  </linearGradient>
  <path fill="url(#dusk)" d="M0 0h150v80H0z"/>
  <path fill="#ffc59f" opacity=".65" d="M12 38h8v-2h5v-2h14v1h7v2h9v1h5v1H12zM2 40h28v1H2zM114 32h10v-2h8v-1h14v2h4v3h-36zM100 35h31v1h-31z"/>
  <path fill="#ffe9c0" d="M59 29h8v1h3v2h2v2h2v3h1v8h-1v3h-2v2h-2v2h-3v1h-8v-1h-3v-2h-2v-2h-2v-3h-1v-8h1v-3h2v-2h2v-2h3z"/>
  <path fill="#ffe5bf" d="M13 48h27v1H13zM46 46h13v1H46zM69 43h12v1H69zM94 50h31v1H94zM30 18h1v3h-1zM29 19h3v1h-3zM78 10h1v1h-1zM118 18h1v1h-1z"/>
  <path fill="#39354a" d="M80 24h3v1h1v1h1v-1h1v-1h2v1h-1v1h-1v1h-2v-1h-1v-1h-3zM74 29h2v1h1v1h1v-1h1v-1h2v1h-2v1h-1v1h-2v-1h-1v-1h-1z"/>`;
  const peaks = ridge(79, [[0,48],[14,40],[28,52],[36,47],[55,63],[68,53],[72,57],[79,50],[100,65],[117,43],[122,47],[137,35],[150,44]], '#91677b', '#bd7e80')
    + ridge(80, [[0,52],[12,45],[16,47],[22,43],[26,48],[29,46],[33,51],[38,54],[44,62],[49,64],[57,72],[78,63],[85,67],[101,51],[114,60],[136,42],[150,47]], '#50516e', '#80637b')
    + path('#f9c6a6', 'M15 49h2v-2h2v-1h1v-2h2v-1h1v2h1v1h1v3h-1v-1h-2v-2h-1v1h-2v2h-2v1h-2zM27 49h1v-2h1v-1h1v2h1v2h-2v-1zM129 48h2v-2h2v-2h2v-2h2v1h4v1h3v1h-6v2h-2v-2h-1v1h-2v2h-2v1h-2z')
    + ridge(80, [[0,57],[13,53],[32,64],[42,66],[54,75],[66,77],[81,72],[117,59],[122,63],[150,48]], '#303e58', '#44526c');
  const sea = `<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#c78e86"/><stop offset=".25" stop-color="#82738b"/><stop offset="1" stop-color="#2c485d"/></linearGradient>
  <path fill="url(#sea)" d="M0 79h150v53H0z"/>
  <path fill="#fcd3a2" d="M45 79h39v1H45zM52 81h21v1H52zM58 83h17v1H58zM51 86h15v1H51zM62 88h9v1h-9zM55 92h10v1H55zM63 96h13v1H63zM52 102h15v1H52zM61 107h9v1h-9zM55 113h6v1h-6z"/>
  <path fill="#f6b294" d="M25 82h22v1H25zM35 85h17v1H35zM67 85h12v1H67zM41 90h15v1H41zM35 94h8v1h-8zM77 96h11v1H77zM56 99h6v1h-6zM71 103h8v1h-8zM37 109h16v1H37zM62 119h9v1h-9zM89 114h11v1H89z"/>
  <path fill="#3a4961" d="M0 84h23v1H0zM12 88h28v1H12zM38 96h16v1H38zM82 101h22v1H82zM28 105h24v1H28zM68 112h12v1H68zM76 121h23v1H76zM45 125h17v1H45z"/>`;
  const lighthouse = `<g transform="translate(98 28)">
    <path fill="#263047" d="M0 0h1v6h3v2h3v2h2v2H7v8h3v3H7v12h1v9h1v14h-18V44h1v-9h1V23h-3v-3h3v-8h-2v-2h2V8h3V6h4z"/>
    <path fill="#e5577a" d="M-3 7h6v1h2v2H-5V8h2z"/>
    <path fill="#ffb067" d="M-6 13H6v6H-6z"/>
    <path fill="#fff4c8" d="M-5 13h3v6h-3zM-1 13h3v6h-3zM3 13h2v6H3z"/>
    <path fill="#fce4c5" d="M-6 23H6v12h1v10h1v12H-8V45h1V35h1z"/>
    <path fill="#a2979a" d="M2 23h4v12h1v10h1v12H3V35H2z"/>
    <path fill="#c24b55" d="M-6 30H6v5h1v2H-7v-2h1zM-7 44H7v1h1v6H-8v-6h1z"/>
    <path fill="#25334a" d="M-3 25h2v3h-2zM-3 39h2v3h-2zM-2 52h4v6h-4z"/>
    <path fill="#242d40" d="M-9 18h18v1H-9zM-10 17h1v4h-1zM9 17h1v4H9z"/>
  </g>
  <path fill="#172a3c" d="M76 82h14v-6h-2v-2h-2v-2h-2v-2h-4v2h-2v2h-2v2h-2v1h2z"/>
  <path fill="#ffcd93" d="M77 77h12v5H77z"/><path fill="#884b55" d="M79 78h2v3h-2zM85 78h2v3h-2z"/>`;
  const coast = path('#152c3e', pine(118, 84, 25) + pine(110, 84, 15) + pine(128, 80, 32) + pine(143, 83, 44)
      + 'M69 82h12v-1h17v2h6v-1h10v-3h22v-5h14v19H94v-2H84v-2H74v-2h-6v-2h-6v-1h7z')
    + path('#415260', 'M67 84h7v-1h10v1h-6v2h-6v-1h-5zM88 83h10v1h-6v2h-5v1h-4v-2h5zM102 86h11v1h-8v2h-6v-1h3z')
    + path('#152939', pine(4,117,53) + pine(14,119,39) + pine(24,119,25) + pine(33,125,21)
      + pine(117,132,24) + pine(127,132,34) + pine(140,132,47) + pine(149,132,31)
      + 'M0 110h23v4h8v3h6v4h5v2h4v3h5v1h4v3h5v2H0zM78 132v-2h10v-2h9v-2h5v-2h5v-4h10v-5h20v-6h13v23z');
  return `<g id="fjord" transform="scale(2)" shape-rendering="crispEdges">${sky}${peaks}${sea}${lighthouse}${coast}</g>`;
}
