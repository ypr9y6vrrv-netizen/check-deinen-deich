# LED-Hauptscheinwerfer: Lichtscheibe, Blende, Tagfahrlicht mit Zähnen, drei Reflektorkammern, Chromlinie, Blinker
from front import *
from shapely.geometry import box
DRLO = Fn([(.523, .6938), (.55, .6969), (.70, .7114), (.80, .7224), (.90, .7309), (1.0, .7386), (1.10, .7454), (1.120, .7448)]); DRLU = Fn([(.523, .6890), (.55, .6918), (.70, .7054), (.80, .7165), (.90, .7258), (1.0, .7343), (1.10, .7420), (1.120, .7442)])
TEETH = [[(.5740, .6922), (.6460, .6990), (.6400, .6914), (.5800, .6867)], [(.7210, .7062), (.7910, .7140), (.7845, .7071), (.7270, .7020)], [(.8610, .7208), (.9420, .7282), (.9350, .7190), (.8695, .7148)]]
W1 = [(.5380, .6882), (.70, .7042), (.80, .7150), (.90, .7245), (1.0, .7325), (1.0360, .7350), (.9985, .6612), (.90, .6512), (.80, .6424), (.70, .6320), (.6080, .6212), (.5180, .6560)]
W2 = [(.6150, .6130), (.70, .6240), (.80, .6345), (.90, .6440), (1.0, .6530), (1.0120, .6490), (.9850, .6320), (.95, .6205), (.895, .6130), (.80, .6015), (.70, .5895), (.6830, .5862)]
CL = Fn([(.592, .6158), (.595, .6165), (.70, .6285), (.80, .6391), (.90, .6480), (1.0, .6574), (1.0260, .6592)])
def quadp(out, mat, S, Q, tol=1.5e-3, off=0., side='B'): patch(out, mat, S, [(np.array([*Q, Q[0]], float), 'k')], tol=tol, ang=5, off=off, side=side)
def rim(out, mat, W, d0, d1, w=0.):
    """Wand am Rand einer Öffnung von Tiefe d0 bis d1"""
    P = np.array([*W, W[0]], float); P = resamp(P, max(24, len(W) * 3), .02); A, B = dp2(d0)(*P.T, 0., True), dp2(d1)(*P.T, 0., True); c = A.mean(0); n = nz(np.cross(np.gradient(A, axis=0), B - A)); grid(out, mat, np.array([A, B]), ref=lambda g: c - g)
def lampf(out, q=1.):
    tol = 3e-4 * q; O = sp(L.LAMP_O, .005); PO = Polygon(O).buffer(0); led, mir = 'led', 'mirror'
    patch(out, 'lens', fend, [(O, ('g', .0016, .0032, .014, 'lampD', 0))], tol=tol * 1.6, ang=12, aniso=1.5, simp=4e-4)
    # Rahmen: schwarze Blende mit zwei Öffnungen, Wände, Rückwand
    w1, w2 = Polygon(W1), Polygon(W2); bz = PO.buffer(-.0012); patch(out, 'lampD', dp2(.0150), [(np.array(bz.exterior.coords), 'k')], [[(np.array([*W1, W1[0]]), 'k')], [(np.array([*W2, W2[0]]), 'k')]], tol=1e-3, ang=8, ntol=7, simp=6e-4); rim(out, 'lampD', O, .004, .017)
    rim(out, 'lampG', W1, .015, .072); rim(out, 'lampD', W2, .015, .060); patch(out, 'lampG', dp2(.072), [(np.array(w1.buffer(.004).exterior.coords), 'k')], tol=3e-3, ang=5, ntol=9); patch(out, 'lampD', dp2(.060), [(np.array(w2.buffer(.003).exterior.coords), 'k')], tol=2e-3, ang=5)
    # Tagfahrlicht mit drei Zähnen
    x = np.r_[ln(.523, 1.09, 40), ln(1.10, 1.1195, 4)]; A, B = np.c_[x, DRLO(x)], np.c_[x, DRLU(x)]; R = []
    for w, d in ((0, .0125), (.06, .0100), (.35, .0088), (.65, .0088), (.94, .0100), (1, .0125)): Q = A + (B - A) * w; R.append(dp2(d)(Q[:, 0], Q[:, 1], 0., True))
    grid(out, led, np.array(R), sharp=(1, 4), ref=lambda g: onorm(np.broadcast_to(x, g.shape[:2]), 0 * g[..., 0]))
    for Q in TEETH: quadp(out, led, dp2(.0125), Q)
    # vordere Winkellinie, Facetten links
    for a, b in (((.5346, .6808), (.5192, .6563)), ((.5192, .6563), (.6080, .6232))): bar(out, 'silver', dp2(.0190), a, b, .0024)
    quadp(out, 'silver', dp2(.0300), [(.5240, .6558), (.5934, .6510), (.6409, .6270), (.6101, .6236)]); quadp(out, mir, dp2(.0400), [(.5380, .6812), (.5642, .6860), (.5565, .6656), (.5254, .6572)]); quadp(out, 'lampK2', dp2(.0420), [(.5642, .6860), (.5929, .6888), (.5820, .6670), (.5709, .6580)]); quadp(out, 'lampK2', dp2(.0520), [(.5929, .6900), (.6583, .6984), (.5940, .6521), (.5565, .6600)])
    # drei Reflektorkammern (Umrisse aus p02): Wabenfeld, gewölbter Facettenspiegel, helle Glaskante, dunkler schräger Steg
    for F, Bw, G_, S_ in (([(.6583, .6984), (.6951, .7016), (.6300, .6390), (.5940, .6521)], [(.6951, .7016), (.7400, .7062), (.7250, .6352), (.6300, .6300)], [(.7400, .7062), (.7549, .7084), (.7288, .6385), (.7220, .6350)], [(.7549, .7084), (.7716, .7100), (.7446, .6410), (.7288, .6385)]),
                          ([(.7716, .7100), (.8269, .7150), (.7770, .6440), (.7446, .6410)], [(.8269, .7150), (.8740, .7200), (.8560, .6485), (.7770, .6400)], [(.8740, .7200), (.8869, .7220), (.8640, .6500), (.8560, .6480)], [(.8869, .7220), (.9000, .7235), (.8765, .6510), (.8640, .6500)]),
                          ([(.9000, .7235), (.9736, .7300), (.9011, .6540), (.8765, .6505)], [(.9736, .7300), (1.0340, .7348), (.9965, .6612), (.9011, .6500)], None, None)):
        quadp(out, 'comb', dp2(.0420), F); bowl(out, mir, dp2(.0400), Bw, .026, 9, 4, facet=1)
        if S_: quadp(out, mir, dp2(.0360), G_); quadp(out, 'lampK2', dp2(.0300), S_); bar(out, 'silver', dp2(.0295), S_[0], S_[3], .0012)
    # Chromlinie
    x = ln(.592, 1.0258, 34); c = CL(x); h = np.interp(x, [.592, .600, 1.018, 1.0258], [.0004, .0027, .0025, .0004]); R = [dp2(d)(x, c + h * k, 0., True) for k, d in ((-1, .0150), (-.8, .0112), (0, .0100), (.8, .0112), (1, .0150))]; grid(out, 'chrome', np.array(R), sharp=(1, 3), ref=lambda g: onorm(np.broadcast_to(x, g.shape[:2]), 0 * g[..., 0]))
    # Blinker: Rippenfeld, Lampe mit Fassung, dunkle Stege, Prismenkante
    ribs(out, 'silver', dp2(.0340), (.6519, .6111), (.7894, .6273), (.6796, .5874), (.7981, .5941), 22, .0024); quadp(out, 'lampK2', dp2(.0500), [(.6400, .6140), (.8100, .6330), (.8000, .5990), (.6850, .5865)]); quadp(out, 'lampG', dp2(.0420), [(.7990, .6300), (1.0050, .6500), (.9700, .6290), (.7990, .6010)])
    e = ln(0, 2 * np.pi, 13); patch(out, 'amber', dp2(.0300), [(np.c_[.7781 + .0060 * np.cos(e), .6081 + .0056 * np.sin(e)], 'k')], tol=2e-3, ang=5); patch(out, 'lampD', dp2(.0306), [(np.c_[.7905 + .0085 * np.cos(e), .6062 + .0062 * np.sin(e)], 'k')], tol=2e-3, ang=5)
    for Q in ([(.8028, .6300), (.8135, .6310), (.8418, .6123), (.8284, .6100)], [(.8569, .6365), (.8706, .6380), (.8928, .6198), (.8793, .6176)], [(.9312, .6430), (.9397, .6440), (.9540, .6287), (.9449, .6254)]): quadp(out, 'lampD', dp2(.0320), Q)
    b0 = np.array([(.7782, .6122), (.8315, .6178), (.8854, .6240), (.9515, .6303)])
    for p, q_ in zip(b0, b0[1:]):
        m = max(3, int(np.hypot(*(q_ - p)) / .0042)); [bar(out, 'lampW', dp2(.0240), p + (q_ - p) * (i + .18) / m, p + (q_ - p) * (i + .82) / m, .0022) for i in range(m)]
