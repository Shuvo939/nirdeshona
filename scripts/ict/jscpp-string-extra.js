        // Nirdeshona patch (scripts/ict/build.mjs): strrev, strupr and strlwr, which HSC textbooks use.
        const _nd_text = (rt, str) => {
            const a = str.v.target;
            let n = str.v.position;
            while (n < a.length && a[n].v !== 0) n++;
            return [a, str.v.position, n];
        };
        rt.regFunc(function (rt, _this, str) {
            const [a, from, to] = _nd_text(rt, str);
            const turned = a.slice(from, to).map((c) => c.v).reverse();
            turned.forEach((v, k) => { a[from + k].v = v; });
            return str;
        }, "global", "strrev", [pchar], pchar);
        for (const [name, lo, hi, d] of [["strupr", 97, 122, -32], ["strlwr", 65, 90, 32]]) {
            rt.regFunc(function (rt, _this, str) {
                const [a, from, to] = _nd_text(rt, str);
                for (let k = from; k < to; k++) if (a[k].v >= lo && a[k].v <= hi) a[k].v += d;
                return str;
            }, "global", name, [pchar], pchar);
        }
