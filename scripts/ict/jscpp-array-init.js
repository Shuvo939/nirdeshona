    // Nirdeshona patch (scripts/ict/build.mjs): array initialisers as in C. A short list is filled
    // with zeros ({1} gives 1, 0, 0…), and the syntax tree is left alone, so a declaration inside a
    // loop or function starts from its own values every time.
    *arrayInit(dimensions, init, type, param) {
        if (dimensions.length === 0) {
            if (init && init.type === "Initializer_zero") return this.rt.val(type, 0, true);
            if (!init) return this.rt.defaultValue(type, true);
            if (init.type !== "Initializer_expr") this.rt.raiseException("dimensions do not agree, too few initializers", param.node);
            const initval = "shorthand" in init ? init.shorthand : yield* this.visit(this, init.Expression, param);
            return this.rt.val(type, this.rt.cast(type, initval).v, true, true);
        }
        const curDim = dimensions[0];
        if (init && init.type === "Initializer_expr") {
            const initializer = "shorthand" in init ? init.shorthand : yield* this.visit(this, init, param);
            if (!this.rt.isArrayType(initializer) || !this.rt.isTypeEqualTo(type, initializer.t.eleType)) {
                this.rt.raiseException("cannot initialize an array to " + this.rt.makeValString(initializer), param.node);
            }
            init = { type: "Initializer_array", Initializers: initializer.v.target.map((e) => ({ type: "Initializer_expr", shorthand: e })) };
        }
        const given = init && init.type === "Initializer_array" ? init.Initializers : [];
        if (given.length > curDim) this.rt.raiseException("dimensions do not agree, " + curDim + " != " + given.length, param.node);
        const arr = [];
        const ret = this.rt.val(this.arrayType(dimensions, type), this.rt.makeArrayPointerValue(arr, 0), true);
        for (let i = 0; i < curDim; i++) {
            arr[i] = yield* this.arrayInit(dimensions.slice(1), i < given.length ? given[i] : init ? { type: "Initializer_zero" } : null, type, param);
        }
        return ret;
    }
    ;
