use strings;
// <- include

export fn greet(name: str) void = {
//        ^ function
//              ^ parameter
//                    ^ type.builtin
	for (let c .. strings::iter(name)) puts(c);
// ^ repeat
//           ^ punctuation.special
//                         ^ function.call
	let n = size(int);
//              ^ type.builtin
};
