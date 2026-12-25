        // Nirdeshona patch (scripts/ict/build.mjs): a scanf that follows C — whitespace in the
        // format skips input whitespace, %d/%f/%s skip leading whitespace, %c reads one char,
        // length modifiers are accepted, &a[i] (array elements) and char arrays are written to.
        const _nd_store = function (pointer, kind, value) {
            const t = pointer.t;
            if (rt.isArrayType(pointer)) {
                const cells = pointer.v.target;
                const at = pointer.v.position || 0;
                if (kind === "s") {
                    if (at + value.length + 1 > cells.length) rt.raiseException("scanf: the char array is too short for the input");
                    for (let k = 0; k < value.length; k++) cells[at + k] = rt.val(t.eleType, value.charCodeAt(k), true);
                    cells[at + value.length] = rt.val(t.eleType, 0, true);
                    return;
                }
                cells[at] = rt.val(t.eleType, kind === "c" ? value.charCodeAt(0) : value, true);
                return;
            }
            if (rt.isNormalPointerType(pointer)) {
                const target = t.targetType;
                if (kind === "s") rt.raiseException("scanf %s needs a char array");
                const v = kind === "c" ? value.charCodeAt(0) : value;
                pointer.v.target.v = rt.val(target, rt.isFloatType && rt.isFloatType(target) ? Number(v) : v, true).v;
                return;
            }
            rt.raiseException("scanf: argument must be an address (use &)");
        };
        const _nd_scan = function (format, args) {
            let assigned = 0;
            let ai = 0;
            const skipWs = () => { const m = input_stream.match(/^\s*/); input_stream = input_stream.slice(m[0].length); };
            for (let i = 0; i < format.length; i++) {
                const ch = format[i];
                if (/\s/.test(ch)) { skipWs(); continue; }
                if (ch !== "%") {
                    if (input_stream[0] === ch) { input_stream = input_stream.slice(1); continue; }
                    break;
                }
                let j = i + 1;
                if (format[j] === "%") { if (input_stream[0] === "%") input_stream = input_stream.slice(1); i = j; continue; }
                while (/[0-9]/.test(format[j] || "")) j++;
                while (/[hlLqjzt]/.test(format[j] || "")) j++;
                const conv = format[j];
                i = j;
                let text = null;
                if (conv === "c") {
                    if (!input_stream.length) break;
                    text = input_stream[0];
                    input_stream = input_stream.slice(1);
                } else {
                    skipWs();
                    let m = null;
                    if (conv === "d" || conv === "i" || conv === "u") m = input_stream.match(/^[-+]?\d+/);
                    else if ("feEgGaA".includes(conv)) m = input_stream.match(/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/);
                    else if (conv === "x" || conv === "X") m = input_stream.match(/^[-+]?(0[xX])?[0-9a-fA-F]+/);
                    else if (conv === "o") m = input_stream.match(/^[-+]?[0-7]+/);
                    else if (conv === "s") m = input_stream.match(/^\S+/);
                    else rt.raiseException(`scanf: %${conv} is not supported here`);
                    if (!m) break;
                    text = m[0];
                    input_stream = input_stream.slice(text.length);
                }
                const target = args[ai++];
                if (!target) rt.raiseException("scanf: fewer addresses than % in the format");
                let value = text;
                if (conv === "d" || conv === "i" || conv === "u") value = parseInt(text, 10);
                else if (conv === "x" || conv === "X") value = parseInt(text, 16);
                else if (conv === "o") value = parseInt(text, 8);
                else if ("feEgGaA".includes(conv)) value = parseFloat(text);
                _nd_store(target, conv === "s" ? "s" : conv === "c" ? "c" : "n", value);
                assigned++;
            }
            return assigned === 0 && !input_stream.trim().length ? -1 : assigned;
        };
        const _scanf = function (rt, _this, pchar, ...args) {
            return rt.val(rt.intTypeLiteral, _nd_scan(rt.getStringFromCharArray(pchar), args));
        };
