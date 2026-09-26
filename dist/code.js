"use strict";
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // node_modules/svg-path-parser/parser.js
  var require_parser = __commonJS({
    "node_modules/svg-path-parser/parser.js"(exports, module) {
      "use strict";
      function peg$subclass(child, parent) {
        function ctor() {
          this.constructor = child;
        }
        ctor.prototype = parent.prototype;
        child.prototype = new ctor();
      }
      function peg$SyntaxError(message, expected, found, location) {
        this.message = message;
        this.expected = expected;
        this.found = found;
        this.location = location;
        this.name = "SyntaxError";
        if (typeof Error.captureStackTrace === "function") {
          Error.captureStackTrace(this, peg$SyntaxError);
        }
      }
      peg$subclass(peg$SyntaxError, Error);
      peg$SyntaxError.buildMessage = function(expected, found) {
        var DESCRIBE_EXPECTATION_FNS = {
          literal: function(expectation) {
            return '"' + literalEscape(expectation.text) + '"';
          },
          "class": function(expectation) {
            var escapedParts = "", i;
            for (i = 0; i < expectation.parts.length; i++) {
              escapedParts += expectation.parts[i] instanceof Array ? classEscape(expectation.parts[i][0]) + "-" + classEscape(expectation.parts[i][1]) : classEscape(expectation.parts[i]);
            }
            return "[" + (expectation.inverted ? "^" : "") + escapedParts + "]";
          },
          any: function(expectation) {
            return "any character";
          },
          end: function(expectation) {
            return "end of input";
          },
          other: function(expectation) {
            return expectation.description;
          }
        };
        function hex(ch) {
          return ch.charCodeAt(0).toString(16).toUpperCase();
        }
        function literalEscape(s) {
          return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
            return "\\x0" + hex(ch);
          }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
            return "\\x" + hex(ch);
          });
        }
        function classEscape(s) {
          return s.replace(/\\/g, "\\\\").replace(/\]/g, "\\]").replace(/\^/g, "\\^").replace(/-/g, "\\-").replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
            return "\\x0" + hex(ch);
          }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
            return "\\x" + hex(ch);
          });
        }
        function describeExpectation(expectation) {
          return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
        }
        function describeExpected(expected2) {
          var descriptions = new Array(expected2.length), i, j;
          for (i = 0; i < expected2.length; i++) {
            descriptions[i] = describeExpectation(expected2[i]);
          }
          descriptions.sort();
          if (descriptions.length > 0) {
            for (i = 1, j = 1; i < descriptions.length; i++) {
              if (descriptions[i - 1] !== descriptions[i]) {
                descriptions[j] = descriptions[i];
                j++;
              }
            }
            descriptions.length = j;
          }
          switch (descriptions.length) {
            case 1:
              return descriptions[0];
            case 2:
              return descriptions[0] + " or " + descriptions[1];
            default:
              return descriptions.slice(0, -1).join(", ") + ", or " + descriptions[descriptions.length - 1];
          }
        }
        function describeFound(found2) {
          return found2 ? '"' + literalEscape(found2) + '"' : "end of input";
        }
        return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
      };
      function peg$parse(input, options) {
        options = options !== void 0 ? options : {};
        var peg$FAILED = {}, peg$startRuleFunctions = { svg_path: peg$parsesvg_path }, peg$startRuleFunction = peg$parsesvg_path, peg$c0 = function(data) {
          if (!data) return [];
          for (var cmds2 = [], i = 0; i < data.length; i++) cmds2 = cmds2.concat.apply(cmds2, data[i]);
          var first = cmds2[0];
          if (first && first.code == "m") {
            delete first.relative;
            first.code = "M";
          }
          return cmds2;
        }, peg$c1 = function(first, more) {
          return merge(first, more);
        }, peg$c2 = /^[Mm]/, peg$c3 = peg$classExpectation(["M", "m"], false, false), peg$c4 = function(c, first, more) {
          var move = commands(c, [first]);
          if (more) move = move.concat(commands(c == "M" ? "L" : "l", more[1]));
          return move;
        }, peg$c5 = /^[Zz]/, peg$c6 = peg$classExpectation(["Z", "z"], false, false), peg$c7 = function() {
          return commands("Z");
        }, peg$c8 = /^[Ll]/, peg$c9 = peg$classExpectation(["L", "l"], false, false), peg$c10 = function(c, args) {
          return commands(c, args);
        }, peg$c11 = /^[Hh]/, peg$c12 = peg$classExpectation(["H", "h"], false, false), peg$c13 = function(c, args) {
          return commands(c, args.map(function(x) {
            return { x };
          }));
        }, peg$c14 = /^[Vv]/, peg$c15 = peg$classExpectation(["V", "v"], false, false), peg$c16 = function(c, args) {
          return commands(c, args.map(function(y) {
            return { y };
          }));
        }, peg$c17 = /^[Cc]/, peg$c18 = peg$classExpectation(["C", "c"], false, false), peg$c19 = function(a, b, c) {
          return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, x: c.x, y: c.y };
        }, peg$c20 = /^[Ss]/, peg$c21 = peg$classExpectation(["S", "s"], false, false), peg$c22 = function(b, c) {
          return { x2: b.x, y2: b.y, x: c.x, y: c.y };
        }, peg$c23 = /^[Qq]/, peg$c24 = peg$classExpectation(["Q", "q"], false, false), peg$c25 = function(a, b) {
          return { x1: a.x, y1: a.y, x: b.x, y: b.y };
        }, peg$c26 = /^[Tt]/, peg$c27 = peg$classExpectation(["T", "t"], false, false), peg$c28 = /^[Aa]/, peg$c29 = peg$classExpectation(["A", "a"], false, false), peg$c30 = function(rx, ry, xrot, large, sweep, xy) {
          return { rx, ry, xAxisRotation: xrot, largeArc: large, sweep, x: xy.x, y: xy.y };
        }, peg$c31 = function(x, y) {
          return { x, y };
        }, peg$c32 = function(n) {
          return n * 1;
        }, peg$c33 = function(parts) {
          return parts.join("") * 1;
        }, peg$c34 = /^[01]/, peg$c35 = peg$classExpectation(["0", "1"], false, false), peg$c36 = function(bit) {
          return bit == "1";
        }, peg$c37 = function() {
          return "";
        }, peg$c38 = ",", peg$c39 = peg$literalExpectation(",", false), peg$c40 = function(parts) {
          return parts.join("");
        }, peg$c41 = ".", peg$c42 = peg$literalExpectation(".", false), peg$c43 = /^[eE]/, peg$c44 = peg$classExpectation(["e", "E"], false, false), peg$c45 = /^[+\-]/, peg$c46 = peg$classExpectation(["+", "-"], false, false), peg$c47 = /^[0-9]/, peg$c48 = peg$classExpectation([["0", "9"]], false, false), peg$c49 = function(digits) {
          return digits.join("");
        }, peg$c50 = /^[ \t\n\r]/, peg$c51 = peg$classExpectation([" ", "	", "\n", "\r"], false, false), peg$currPos = 0, peg$savedPos = 0, peg$posDetailsCache = [{ line: 1, column: 1 }], peg$maxFailPos = 0, peg$maxFailExpected = [], peg$silentFails = 0, peg$result;
        if ("startRule" in options) {
          if (!(options.startRule in peg$startRuleFunctions)) {
            throw new Error(`Can't start parsing from rule "` + options.startRule + '".');
          }
          peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
        }
        function text() {
          return input.substring(peg$savedPos, peg$currPos);
        }
        function location() {
          return peg$computeLocation(peg$savedPos, peg$currPos);
        }
        function expected(description, location2) {
          location2 = location2 !== void 0 ? location2 : peg$computeLocation(peg$savedPos, peg$currPos);
          throw peg$buildStructuredError(
            [peg$otherExpectation(description)],
            input.substring(peg$savedPos, peg$currPos),
            location2
          );
        }
        function error(message, location2) {
          location2 = location2 !== void 0 ? location2 : peg$computeLocation(peg$savedPos, peg$currPos);
          throw peg$buildSimpleError(message, location2);
        }
        function peg$literalExpectation(text2, ignoreCase) {
          return { type: "literal", text: text2, ignoreCase };
        }
        function peg$classExpectation(parts, inverted, ignoreCase) {
          return { type: "class", parts, inverted, ignoreCase };
        }
        function peg$anyExpectation() {
          return { type: "any" };
        }
        function peg$endExpectation() {
          return { type: "end" };
        }
        function peg$otherExpectation(description) {
          return { type: "other", description };
        }
        function peg$computePosDetails(pos) {
          var details = peg$posDetailsCache[pos], p;
          if (details) {
            return details;
          } else {
            p = pos - 1;
            while (!peg$posDetailsCache[p]) {
              p--;
            }
            details = peg$posDetailsCache[p];
            details = {
              line: details.line,
              column: details.column
            };
            while (p < pos) {
              if (input.charCodeAt(p) === 10) {
                details.line++;
                details.column = 1;
              } else {
                details.column++;
              }
              p++;
            }
            peg$posDetailsCache[pos] = details;
            return details;
          }
        }
        function peg$computeLocation(startPos, endPos) {
          var startPosDetails = peg$computePosDetails(startPos), endPosDetails = peg$computePosDetails(endPos);
          return {
            start: {
              offset: startPos,
              line: startPosDetails.line,
              column: startPosDetails.column
            },
            end: {
              offset: endPos,
              line: endPosDetails.line,
              column: endPosDetails.column
            }
          };
        }
        function peg$fail(expected2) {
          if (peg$currPos < peg$maxFailPos) {
            return;
          }
          if (peg$currPos > peg$maxFailPos) {
            peg$maxFailPos = peg$currPos;
            peg$maxFailExpected = [];
          }
          peg$maxFailExpected.push(expected2);
        }
        function peg$buildSimpleError(message, location2) {
          return new peg$SyntaxError(message, null, null, location2);
        }
        function peg$buildStructuredError(expected2, found, location2) {
          return new peg$SyntaxError(
            peg$SyntaxError.buildMessage(expected2, found),
            expected2,
            found,
            location2
          );
        }
        function peg$parsesvg_path() {
          var s0, s1, s2, s3, s4;
          s0 = peg$currPos;
          s1 = [];
          s2 = peg$parsewsp();
          while (s2 !== peg$FAILED) {
            s1.push(s2);
            s2 = peg$parsewsp();
          }
          if (s1 !== peg$FAILED) {
            s2 = peg$parsemoveTo_drawTo_commandGroups();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = [];
              s4 = peg$parsewsp();
              while (s4 !== peg$FAILED) {
                s3.push(s4);
                s4 = peg$parsewsp();
              }
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c0(s2);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsemoveTo_drawTo_commandGroups() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsemoveTo_drawTo_commandGroup();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = [];
            s5 = peg$parsewsp();
            while (s5 !== peg$FAILED) {
              s4.push(s5);
              s5 = peg$parsewsp();
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsemoveTo_drawTo_commandGroup();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = [];
              s5 = peg$parsewsp();
              while (s5 !== peg$FAILED) {
                s4.push(s5);
                s5 = peg$parsewsp();
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsemoveTo_drawTo_commandGroup();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsemoveTo_drawTo_commandGroup() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsemoveto();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = [];
            s5 = peg$parsewsp();
            while (s5 !== peg$FAILED) {
              s4.push(s5);
              s5 = peg$parsewsp();
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsedrawto_command();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = [];
              s5 = peg$parsewsp();
              while (s5 !== peg$FAILED) {
                s4.push(s5);
                s5 = peg$parsewsp();
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsedrawto_command();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsedrawto_command() {
          var s0;
          s0 = peg$parseclosepath();
          if (s0 === peg$FAILED) {
            s0 = peg$parselineto();
            if (s0 === peg$FAILED) {
              s0 = peg$parsehorizontal_lineto();
              if (s0 === peg$FAILED) {
                s0 = peg$parsevertical_lineto();
                if (s0 === peg$FAILED) {
                  s0 = peg$parsecurveto();
                  if (s0 === peg$FAILED) {
                    s0 = peg$parsesmooth_curveto();
                    if (s0 === peg$FAILED) {
                      s0 = peg$parsequadratic_bezier_curveto();
                      if (s0 === peg$FAILED) {
                        s0 = peg$parsesmooth_quadratic_bezier_curveto();
                        if (s0 === peg$FAILED) {
                          s0 = peg$parseelliptical_arc();
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          return s0;
        }
        function peg$parsemoveto() {
          var s0, s1, s2, s3, s4, s5, s6;
          s0 = peg$currPos;
          if (peg$c2.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c3);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecoordinate_pair();
              if (s3 !== peg$FAILED) {
                s4 = peg$currPos;
                s5 = peg$parsecomma_wsp();
                if (s5 === peg$FAILED) {
                  s5 = null;
                }
                if (s5 !== peg$FAILED) {
                  s6 = peg$parselineto_argument_sequence();
                  if (s6 !== peg$FAILED) {
                    s5 = [s5, s6];
                    s4 = s5;
                  } else {
                    peg$currPos = s4;
                    s4 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s4;
                  s4 = peg$FAILED;
                }
                if (s4 === peg$FAILED) {
                  s4 = null;
                }
                if (s4 !== peg$FAILED) {
                  peg$savedPos = s0;
                  s1 = peg$c4(s1, s3, s4);
                  s0 = s1;
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parseclosepath() {
          var s0, s1;
          s0 = peg$currPos;
          if (peg$c5.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c6);
            }
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c7();
          }
          s0 = s1;
          return s0;
        }
        function peg$parselineto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c8.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c9);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parselineto_argument_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c10(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parselineto_argument_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsecoordinate_pair();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsecoordinate_pair();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsecoordinate_pair();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsehorizontal_lineto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c11.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c12);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecoordinate_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c13(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsecoordinate_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsenumber();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsenumber();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsenumber();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsevertical_lineto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c14.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c15);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecoordinate_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c16(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsecurveto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c17.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c18);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecurveto_argument_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c10(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsecurveto_argument_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsecurveto_argument();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsecurveto_argument();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsecurveto_argument();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsecurveto_argument() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsecoordinate_pair();
          if (s1 !== peg$FAILED) {
            s2 = peg$parsecomma_wsp();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecoordinate_pair();
              if (s3 !== peg$FAILED) {
                s4 = peg$parsecomma_wsp();
                if (s4 === peg$FAILED) {
                  s4 = null;
                }
                if (s4 !== peg$FAILED) {
                  s5 = peg$parsecoordinate_pair();
                  if (s5 !== peg$FAILED) {
                    peg$savedPos = s0;
                    s1 = peg$c19(s1, s3, s5);
                    s0 = s1;
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsesmooth_curveto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c20.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c21);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsesmooth_curveto_argument_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c10(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsesmooth_curveto_argument_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsesmooth_curveto_argument();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsesmooth_curveto_argument();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsesmooth_curveto_argument();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsesmooth_curveto_argument() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          s1 = peg$parsecoordinate_pair();
          if (s1 !== peg$FAILED) {
            s2 = peg$parsecomma_wsp();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecoordinate_pair();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c22(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsequadratic_bezier_curveto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c23.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c24);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsequadratic_bezier_curveto_argument_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c10(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsequadratic_bezier_curveto_argument_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsequadratic_bezier_curveto_argument();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsequadratic_bezier_curveto_argument();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsequadratic_bezier_curveto_argument();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsequadratic_bezier_curveto_argument() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          s1 = peg$parsecoordinate_pair();
          if (s1 !== peg$FAILED) {
            s2 = peg$parsecomma_wsp();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsecoordinate_pair();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c25(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsesmooth_quadratic_bezier_curveto() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c26.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c27);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsesmooth_quadratic_bezier_curveto_argument_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c10(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsesmooth_quadratic_bezier_curveto_argument_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parsecoordinate_pair();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parsecoordinate_pair();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parsecoordinate_pair();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parseelliptical_arc() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          if (peg$c28.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c29);
            }
          }
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$parsewsp();
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$parsewsp();
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parseelliptical_arc_argument_sequence();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c10(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parseelliptical_arc_argument_sequence() {
          var s0, s1, s2, s3, s4, s5;
          s0 = peg$currPos;
          s1 = peg$parseelliptical_arc_argument();
          if (s1 !== peg$FAILED) {
            s2 = [];
            s3 = peg$currPos;
            s4 = peg$parsecomma_wsp();
            if (s4 === peg$FAILED) {
              s4 = null;
            }
            if (s4 !== peg$FAILED) {
              s5 = peg$parseelliptical_arc_argument();
              if (s5 !== peg$FAILED) {
                s4 = [s4, s5];
                s3 = s4;
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            } else {
              peg$currPos = s3;
              s3 = peg$FAILED;
            }
            while (s3 !== peg$FAILED) {
              s2.push(s3);
              s3 = peg$currPos;
              s4 = peg$parsecomma_wsp();
              if (s4 === peg$FAILED) {
                s4 = null;
              }
              if (s4 !== peg$FAILED) {
                s5 = peg$parseelliptical_arc_argument();
                if (s5 !== peg$FAILED) {
                  s4 = [s4, s5];
                  s3 = s4;
                } else {
                  peg$currPos = s3;
                  s3 = peg$FAILED;
                }
              } else {
                peg$currPos = s3;
                s3 = peg$FAILED;
              }
            }
            if (s2 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c1(s1, s2);
              s0 = s1;
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parseelliptical_arc_argument() {
          var s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11;
          s0 = peg$currPos;
          s1 = peg$parsenonnegative_number();
          if (s1 !== peg$FAILED) {
            s2 = peg$parsecomma_wsp();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsenonnegative_number();
              if (s3 !== peg$FAILED) {
                s4 = peg$parsecomma_wsp();
                if (s4 === peg$FAILED) {
                  s4 = null;
                }
                if (s4 !== peg$FAILED) {
                  s5 = peg$parsenumber();
                  if (s5 !== peg$FAILED) {
                    s6 = peg$parsecomma_wsp();
                    if (s6 !== peg$FAILED) {
                      s7 = peg$parseflag();
                      if (s7 !== peg$FAILED) {
                        s8 = peg$parsecomma_wsp();
                        if (s8 === peg$FAILED) {
                          s8 = null;
                        }
                        if (s8 !== peg$FAILED) {
                          s9 = peg$parseflag();
                          if (s9 !== peg$FAILED) {
                            s10 = peg$parsecomma_wsp();
                            if (s10 === peg$FAILED) {
                              s10 = null;
                            }
                            if (s10 !== peg$FAILED) {
                              s11 = peg$parsecoordinate_pair();
                              if (s11 !== peg$FAILED) {
                                peg$savedPos = s0;
                                s1 = peg$c30(s1, s3, s5, s7, s9, s11);
                                s0 = s1;
                              } else {
                                peg$currPos = s0;
                                s0 = peg$FAILED;
                              }
                            } else {
                              peg$currPos = s0;
                              s0 = peg$FAILED;
                            }
                          } else {
                            peg$currPos = s0;
                            s0 = peg$FAILED;
                          }
                        } else {
                          peg$currPos = s0;
                          s0 = peg$FAILED;
                        }
                      } else {
                        peg$currPos = s0;
                        s0 = peg$FAILED;
                      }
                    } else {
                      peg$currPos = s0;
                      s0 = peg$FAILED;
                    }
                  } else {
                    peg$currPos = s0;
                    s0 = peg$FAILED;
                  }
                } else {
                  peg$currPos = s0;
                  s0 = peg$FAILED;
                }
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsecoordinate_pair() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          s1 = peg$parsenumber();
          if (s1 !== peg$FAILED) {
            s2 = peg$parsecomma_wsp();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsenumber();
              if (s3 !== peg$FAILED) {
                peg$savedPos = s0;
                s1 = peg$c31(s1, s3);
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          return s0;
        }
        function peg$parsenonnegative_number() {
          var s0, s1;
          s0 = peg$currPos;
          s1 = peg$parsefloating_point_constant();
          if (s1 === peg$FAILED) {
            s1 = peg$parsedigit_sequence();
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c32(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parsenumber() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          s1 = peg$currPos;
          s2 = peg$parsesign();
          if (s2 === peg$FAILED) {
            s2 = null;
          }
          if (s2 !== peg$FAILED) {
            s3 = peg$parsefloating_point_constant();
            if (s3 !== peg$FAILED) {
              s2 = [s2, s3];
              s1 = s2;
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 === peg$FAILED) {
            s1 = peg$currPos;
            s2 = peg$parsesign();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = peg$parsedigit_sequence();
              if (s3 !== peg$FAILED) {
                s2 = [s2, s3];
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c33(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parseflag() {
          var s0, s1;
          s0 = peg$currPos;
          if (peg$c34.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c35);
            }
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c36(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parsecomma_wsp() {
          var s0, s1, s2, s3, s4;
          s0 = peg$currPos;
          s1 = [];
          s2 = peg$parsewsp();
          if (s2 !== peg$FAILED) {
            while (s2 !== peg$FAILED) {
              s1.push(s2);
              s2 = peg$parsewsp();
            }
          } else {
            s1 = peg$FAILED;
          }
          if (s1 !== peg$FAILED) {
            s2 = peg$parsecomma();
            if (s2 === peg$FAILED) {
              s2 = null;
            }
            if (s2 !== peg$FAILED) {
              s3 = [];
              s4 = peg$parsewsp();
              while (s4 !== peg$FAILED) {
                s3.push(s4);
                s4 = peg$parsewsp();
              }
              if (s3 !== peg$FAILED) {
                s1 = [s1, s2, s3];
                s0 = s1;
              } else {
                peg$currPos = s0;
                s0 = peg$FAILED;
              }
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
          if (s0 === peg$FAILED) {
            s0 = peg$currPos;
            s1 = peg$currPos;
            s2 = peg$parsecomma();
            if (s2 !== peg$FAILED) {
              s3 = [];
              s4 = peg$parsewsp();
              while (s4 !== peg$FAILED) {
                s3.push(s4);
                s4 = peg$parsewsp();
              }
              if (s3 !== peg$FAILED) {
                s2 = [s2, s3];
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
            if (s1 !== peg$FAILED) {
              peg$savedPos = s0;
              s1 = peg$c37();
            }
            s0 = s1;
          }
          return s0;
        }
        function peg$parsecomma() {
          var s0;
          if (input.charCodeAt(peg$currPos) === 44) {
            s0 = peg$c38;
            peg$currPos++;
          } else {
            s0 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c39);
            }
          }
          return s0;
        }
        function peg$parsefloating_point_constant() {
          var s0, s1, s2, s3;
          s0 = peg$currPos;
          s1 = peg$currPos;
          s2 = peg$parsefractional_constant();
          if (s2 !== peg$FAILED) {
            s3 = peg$parseexponent();
            if (s3 === peg$FAILED) {
              s3 = null;
            }
            if (s3 !== peg$FAILED) {
              s2 = [s2, s3];
              s1 = s2;
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 === peg$FAILED) {
            s1 = peg$currPos;
            s2 = peg$parsedigit_sequence();
            if (s2 !== peg$FAILED) {
              s3 = peg$parseexponent();
              if (s3 !== peg$FAILED) {
                s2 = [s2, s3];
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c40(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parsefractional_constant() {
          var s0, s1, s2, s3, s4;
          s0 = peg$currPos;
          s1 = peg$currPos;
          s2 = peg$parsedigit_sequence();
          if (s2 === peg$FAILED) {
            s2 = null;
          }
          if (s2 !== peg$FAILED) {
            if (input.charCodeAt(peg$currPos) === 46) {
              s3 = peg$c41;
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$c42);
              }
            }
            if (s3 !== peg$FAILED) {
              s4 = peg$parsedigit_sequence();
              if (s4 !== peg$FAILED) {
                s2 = [s2, s3, s4];
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 === peg$FAILED) {
            s1 = peg$currPos;
            s2 = peg$parsedigit_sequence();
            if (s2 !== peg$FAILED) {
              if (input.charCodeAt(peg$currPos) === 46) {
                s3 = peg$c41;
                peg$currPos++;
              } else {
                s3 = peg$FAILED;
                if (peg$silentFails === 0) {
                  peg$fail(peg$c42);
                }
              }
              if (s3 !== peg$FAILED) {
                s2 = [s2, s3];
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c40(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parseexponent() {
          var s0, s1, s2, s3, s4;
          s0 = peg$currPos;
          s1 = peg$currPos;
          if (peg$c43.test(input.charAt(peg$currPos))) {
            s2 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c44);
            }
          }
          if (s2 !== peg$FAILED) {
            s3 = peg$parsesign();
            if (s3 === peg$FAILED) {
              s3 = null;
            }
            if (s3 !== peg$FAILED) {
              s4 = peg$parsedigit_sequence();
              if (s4 !== peg$FAILED) {
                s2 = [s2, s3, s4];
                s1 = s2;
              } else {
                peg$currPos = s1;
                s1 = peg$FAILED;
              }
            } else {
              peg$currPos = s1;
              s1 = peg$FAILED;
            }
          } else {
            peg$currPos = s1;
            s1 = peg$FAILED;
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c40(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parsesign() {
          var s0;
          if (peg$c45.test(input.charAt(peg$currPos))) {
            s0 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s0 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c46);
            }
          }
          return s0;
        }
        function peg$parsedigit_sequence() {
          var s0, s1, s2;
          s0 = peg$currPos;
          s1 = [];
          if (peg$c47.test(input.charAt(peg$currPos))) {
            s2 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c48);
            }
          }
          if (s2 !== peg$FAILED) {
            while (s2 !== peg$FAILED) {
              s1.push(s2);
              if (peg$c47.test(input.charAt(peg$currPos))) {
                s2 = input.charAt(peg$currPos);
                peg$currPos++;
              } else {
                s2 = peg$FAILED;
                if (peg$silentFails === 0) {
                  peg$fail(peg$c48);
                }
              }
            }
          } else {
            s1 = peg$FAILED;
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c49(s1);
          }
          s0 = s1;
          return s0;
        }
        function peg$parsewsp() {
          var s0, s1;
          s0 = peg$currPos;
          if (peg$c50.test(input.charAt(peg$currPos))) {
            s1 = input.charAt(peg$currPos);
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$c51);
            }
          }
          if (s1 !== peg$FAILED) {
            peg$savedPos = s0;
            s1 = peg$c37();
          }
          s0 = s1;
          return s0;
        }
        function merge(first, more) {
          if (!more) return [first];
          for (var a = [first], i = 0, l = more.length; i < l; i++) a[i + 1] = more[i][1];
          return a;
        }
        var cmds = { m: "moveto", l: "lineto", h: "horizontal lineto", v: "vertical lineto", c: "curveto", s: "smooth curveto", q: "quadratic curveto", t: "smooth quadratic curveto", a: "elliptical arc", z: "closepath" };
        for (var code in cmds) cmds[code.toUpperCase()] = cmds[code];
        function commands(code2, args) {
          if (!args) args = [{}];
          for (var i = args.length; i--; ) {
            var cmd = { code: code2, command: cmds[code2] };
            if (code2 == code2.toLowerCase()) cmd.relative = true;
            for (var k in args[i]) cmd[k] = args[i][k];
            args[i] = cmd;
          }
          return args;
        }
        peg$result = peg$startRuleFunction();
        if (peg$result !== peg$FAILED && peg$currPos === input.length) {
          return peg$result;
        } else {
          if (peg$result !== peg$FAILED && peg$currPos < input.length) {
            peg$fail(peg$endExpectation());
          }
          throw peg$buildStructuredError(
            peg$maxFailExpected,
            peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
            peg$maxFailPos < input.length ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1) : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
          );
        }
      }
      module.exports = {
        SyntaxError: peg$SyntaxError,
        parse: peg$parse
      };
    }
  });

  // node_modules/svg-path-parser/index.js
  var require_svg_path_parser = __commonJS({
    "node_modules/svg-path-parser/index.js"(exports, module) {
      var parserFunction = require_parser().parse;
      parserFunction.parseSVG = parserFunction;
      parserFunction.makeAbsolute = makeSVGPathCommandsAbsolute;
      module.exports = parserFunction;
      function makeSVGPathCommandsAbsolute(commands) {
        var subpathStart, prevCmd = { x: 0, y: 0 };
        var attr = { x: "x0", y: "y0", x1: "x0", y1: "y0", x2: "x0", y2: "y0" };
        commands.forEach(function(cmd) {
          if (cmd.command === "moveto") subpathStart = cmd;
          cmd.x0 = prevCmd.x;
          cmd.y0 = prevCmd.y;
          for (var a in attr) if (a in cmd) cmd[a] += cmd.relative ? cmd[attr[a]] : 0;
          if (!("x" in cmd)) cmd.x = prevCmd.x;
          if (!("y" in cmd)) cmd.y = prevCmd.y;
          cmd.relative = false;
          cmd.code = cmd.code.toUpperCase();
          if (cmd.command == "closepath") {
            cmd.x = subpathStart.x;
            cmd.y = subpathStart.y;
          }
          prevCmd = cmd;
        });
        return commands;
      }
    }
  });

  // src/core/color.ts
  function hexToIRColor(hex, opacity = 1) {
    if (!hex || typeof hex !== "string") {
      return { r: 0, g: 0, b: 0, a: opacity };
    }
    let clean = hex.trim().replace(/^#/, "");
    if (clean.length === 3 || clean.length === 4) {
      clean = clean.split("").map((c) => c + c).join("");
    }
    if (clean.length < 6) {
      return { r: 0, g: 0, b: 0, a: opacity };
    }
    const r = parseInt(clean.substring(0, 2), 16) / 255;
    const g = parseInt(clean.substring(2, 4), 16) / 255;
    const b = parseInt(clean.substring(4, 6), 16) / 255;
    let a = opacity;
    if (clean.length >= 8) {
      const hexAlpha = parseInt(clean.substring(6, 8), 16) / 255;
      a = a * hexAlpha;
    }
    return {
      r: Number.isNaN(r) ? 0 : Math.max(0, Math.min(1, r)),
      g: Number.isNaN(g) ? 0 : Math.max(0, Math.min(1, g)),
      b: Number.isNaN(b) ? 0 : Math.max(0, Math.min(1, b)),
      a: Number.isNaN(a) ? 1 : Math.max(0, Math.min(1, a))
    };
  }

  // src/core/path.ts
  var import_svg_path_parser = __toESM(require_svg_path_parser(), 1);
  var { parseSVG, makeAbsolute } = import_svg_path_parser.default;
  function formatCoord(n) {
    if (typeof n !== "number" || isNaN(n) || !isFinite(n)) return "0";
    const rounded = Number(n.toFixed(4));
    return (rounded === 0 ? 0 : rounded).toString();
  }
  function quadToCubic(x0, y0, qx, qy, x, y) {
    return {
      x1: x0 + 2 / 3 * (qx - x0),
      y1: y0 + 2 / 3 * (qy - y0),
      x2: x + 2 / 3 * (qx - x),
      y2: y + 2 / 3 * (qy - y),
      x,
      y
    };
  }
  function reflect(origin, point) {
    return point ? { x: 2 * origin.x - point.x, y: 2 * origin.y - point.y } : { ...origin };
  }
  function arcToCubic(x0, y0, rx, ry, angle, largeArc, sweep, x, y) {
    if (rx === 0 || ry === 0) {
      return [{ x1: x0, y1: y0, x2: x, y2: y, x, y }];
    }
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    const phi = angle * Math.PI / 180;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const dx = (x0 - x) / 2;
    const dy = (y0 - y) / 2;
    const x1p = cosPhi * dx + sinPhi * dy;
    const y1p = -sinPhi * dx + cosPhi * dy;
    const cr = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
    if (cr > 1) {
      const s = Math.sqrt(cr);
      rx *= s;
      ry *= s;
    }
    const sign = largeArc === sweep ? -1 : 1;
    const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
    const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    const factor = sign * Math.sqrt(Math.max(0, num / Math.max(1e-9, den)));
    const cxp = factor * (rx * y1p / ry);
    const cyp = factor * (-(ry * x1p) / rx);
    const cx = cosPhi * cxp - sinPhi * cyp + (x0 + x) / 2;
    const cy = sinPhi * cxp + cosPhi * cyp + (y0 + y) / 2;
    function vecAngle(ux, uy, vx, vy) {
      const dot = ux * vx + uy * vy;
      const len = Math.sqrt(ux * ux + uy * uy) * Math.sqrt(vx * vx + vy * vy);
      let ang = Math.acos(Math.max(-1, Math.min(1, len === 0 ? 0 : dot / len)));
      if (ux * vy - uy * vx < 0) ang = -ang;
      return ang;
    }
    const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dTheta = vecAngle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweep && dTheta > 0) dTheta -= 2 * Math.PI;
    if (sweep && dTheta < 0) dTheta += 2 * Math.PI;
    const segments = Math.ceil(Math.abs(dTheta) / (Math.PI / 2));
    const delta = dTheta / segments;
    const t = 8 / 3 * Math.sin(delta / 4) * Math.sin(delta / 4) / Math.sin(delta / 2);
    const beziers = [];
    let currentTheta = theta1;
    let curX = x0;
    let curY = y0;
    for (let i = 0; i < segments; i++) {
      const nextTheta = currentTheta + delta;
      const cosT1 = Math.cos(currentTheta);
      const sinT1 = Math.sin(currentTheta);
      const cosT2 = Math.cos(nextTheta);
      const sinT2 = Math.sin(nextTheta);
      const epX1 = -rx * cosPhi * sinT1 - ry * sinPhi * cosT1;
      const epY1 = -rx * sinPhi * sinT1 + ry * cosPhi * cosT1;
      const epX2 = -rx * cosPhi * sinT2 - ry * sinPhi * cosT2;
      const epY2 = -rx * sinPhi * sinT2 + ry * cosPhi * cosT2;
      const cp1x = curX + t * epX1;
      const cp1y = curY + t * epY1;
      let endX;
      let endY;
      if (i === segments - 1) {
        endX = x;
        endY = y;
      } else {
        endX = cosPhi * rx * cosT2 - sinPhi * ry * sinT2 + cx;
        endY = sinPhi * rx * cosT2 + cosPhi * ry * sinT2 + cy;
      }
      const cp2x = endX - t * epX2;
      const cp2y = endY - t * epY2;
      beziers.push({ x1: cp1x, y1: cp1y, x2: cp2x, y2: cp2y, x: endX, y: endY });
      currentTheta = nextTheta;
      curX = endX;
      curY = endY;
    }
    return beziers;
  }
  function normalizeCommandsToFigma(commands, offsetX = 0, offsetY = 0) {
    if (!commands || commands.length === 0) return "";
    const abs = makeAbsolute(commands);
    const out = [];
    let lastCubicControl = null;
    let lastQuadControl = null;
    for (const c of abs) {
      switch (c.command) {
        case "moveto":
          out.push(`M ${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`);
          lastCubicControl = lastQuadControl = null;
          break;
        case "lineto":
        case "horizontal lineto":
        case "vertical lineto":
          out.push(`L ${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`);
          lastCubicControl = lastQuadControl = null;
          break;
        case "closepath":
          out.push("Z");
          lastCubicControl = lastQuadControl = null;
          break;
        case "curveto":
          out.push(
            `C ${formatCoord(c.x1 - offsetX)} ${formatCoord(c.y1 - offsetY)} ${formatCoord(c.x2 - offsetX)} ${formatCoord(c.y2 - offsetY)} ${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`
          );
          lastCubicControl = { x: c.x2, y: c.y2 };
          lastQuadControl = null;
          break;
        case "smooth curveto": {
          const c1 = reflect({ x: c.x0, y: c.y0 }, lastCubicControl);
          out.push(
            `C ${formatCoord(c1.x - offsetX)} ${formatCoord(c1.y - offsetY)} ${formatCoord(c.x2 - offsetX)} ${formatCoord(c.y2 - offsetY)} ${formatCoord(c.x - offsetX)} ${formatCoord(c.y - offsetY)}`
          );
          lastCubicControl = { x: c.x2, y: c.y2 };
          lastQuadControl = null;
          break;
        }
        case "quadratic curveto": {
          const cubic = quadToCubic(c.x0, c.y0, c.x1, c.y1, c.x, c.y);
          out.push(
            `C ${formatCoord(cubic.x1 - offsetX)} ${formatCoord(cubic.y1 - offsetY)} ${formatCoord(cubic.x2 - offsetX)} ${formatCoord(cubic.y2 - offsetY)} ${formatCoord(cubic.x - offsetX)} ${formatCoord(cubic.y - offsetY)}`
          );
          lastCubicControl = null;
          lastQuadControl = { x: c.x1, y: c.y1 };
          break;
        }
        case "smooth quadratic curveto": {
          const q = reflect({ x: c.x0, y: c.y0 }, lastQuadControl);
          const cubic = quadToCubic(c.x0, c.y0, q.x, q.y, c.x, c.y);
          out.push(
            `C ${formatCoord(cubic.x1 - offsetX)} ${formatCoord(cubic.y1 - offsetY)} ${formatCoord(cubic.x2 - offsetX)} ${formatCoord(cubic.y2 - offsetY)} ${formatCoord(cubic.x - offsetX)} ${formatCoord(cubic.y - offsetY)}`
          );
          lastCubicControl = null;
          lastQuadControl = q;
          break;
        }
        case "elliptical arc": {
          const beziers = arcToCubic(
            c.x0,
            c.y0,
            c.rx,
            c.ry,
            c.xAxisRotation || 0,
            c.largeArc ? 1 : 0,
            c.sweep ? 1 : 0,
            c.x,
            c.y
          );
          for (const b of beziers) {
            out.push(
              `C ${formatCoord(b.x1 - offsetX)} ${formatCoord(b.y1 - offsetY)} ${formatCoord(b.x2 - offsetX)} ${formatCoord(b.y2 - offsetY)} ${formatCoord(b.x - offsetX)} ${formatCoord(b.y - offsetY)}`
            );
          }
          lastCubicControl = null;
          lastQuadControl = null;
          break;
        }
        default:
          break;
      }
    }
    if (out.length > 0 && !out[0].startsWith("M")) {
      out.unshift("M 0 0");
    }
    return out.join(" ");
  }
  function fallbackSanitizeSvgString(rawStr, offsetX = 0, offsetY = 0) {
    let s = rawStr.replace(/,/g, " ");
    s = s.replace(/([a-zA-Z])([0-9\.-])/g, "$1 $2");
    s = s.replace(/([0-9\.-])([a-zA-Z])/g, "$1 $2");
    s = s.replace(/\s+/g, " ").trim();
    if (!s.startsWith("M") && !s.startsWith("m")) {
      s = "M 0 0 " + s;
    }
    return s;
  }
  function convertPenpotPathToSvgString(content, offsetX = 0, offsetY = 0) {
    if (!content) return "";
    if (typeof content === "string") {
      const trimmed = content.trim();
      if (trimmed.length === 0) return "";
      try {
        const commands = parseSVG(trimmed);
        if (commands && commands.length > 0) {
          return normalizeCommandsToFigma(commands, offsetX, offsetY);
        }
      } catch (err) {
        console.warn("[Penpot Importer] svg-path-parser failed, using fallback sanitizer:", err.message);
        return fallbackSanitizeSvgString(trimmed, offsetX, offsetY);
      }
      return fallbackSanitizeSvgString(trimmed, offsetX, offsetY);
    }
    if (Array.isArray(content)) {
      const rawParts = [];
      for (const cmd of content) {
        if (!cmd) continue;
        const command = (cmd.command || cmd.type || "").toLowerCase();
        const params = cmd.params || cmd;
        switch (command) {
          case "move-to":
          case "moveto":
          case "m":
            if (params.x !== void 0 && params.y !== void 0) {
              rawParts.push(`M ${params.x} ${params.y}`);
            }
            break;
          case "line-to":
          case "lineto":
          case "l":
            if (params.x !== void 0 && params.y !== void 0) {
              rawParts.push(`L ${params.x} ${params.y}`);
            }
            break;
          case "curve-to":
          case "curveto":
          case "c": {
            const x1 = params.x1 ?? params.c1x ?? 0;
            const y1 = params.y1 ?? params.c1y ?? 0;
            const x2 = params.x2 ?? params.c2x ?? 0;
            const y2 = params.y2 ?? params.c2y ?? 0;
            const x = params.x ?? 0;
            const y = params.y ?? 0;
            rawParts.push(`C ${x1} ${y1} ${x2} ${y2} ${x} ${y}`);
            break;
          }
          case "smooth-curve-to":
          case "smoothcurveto":
          case "s": {
            const x2 = params.x2 ?? params.c2x ?? 0;
            const y2 = params.y2 ?? params.c2y ?? 0;
            const x = params.x ?? 0;
            const y = params.y ?? 0;
            rawParts.push(`S ${x2} ${y2} ${x} ${y}`);
            break;
          }
          case "quad-to":
          case "quadratic-curve-to":
          case "q": {
            const qx = params.qx ?? params.x1 ?? 0;
            const qy = params.qy ?? params.y1 ?? 0;
            const x = params.x ?? 0;
            const y = params.y ?? 0;
            rawParts.push(`Q ${qx} ${qy} ${x} ${y}`);
            break;
          }
          case "arc-to":
          case "arc":
          case "a": {
            const rx = params.rx ?? 0;
            const ry = params.ry ?? 0;
            const rot = params.xAxisRotation ?? params.rotation ?? 0;
            const large = params.largeArc ? 1 : 0;
            const sweep = params.sweep ? 1 : 0;
            const x = params.x ?? 0;
            const y = params.y ?? 0;
            rawParts.push(`A ${rx} ${ry} ${rot} ${large} ${sweep} ${x} ${y}`);
            break;
          }
          case "close-path":
          case "closepath":
          case "z":
            rawParts.push("Z");
            break;
          default:
            break;
        }
      }
      if (rawParts.length > 0) {
        try {
          const assembled = rawParts.join(" ");
          const commands = parseSVG(assembled);
          return normalizeCommandsToFigma(commands, offsetX, offsetY);
        } catch (err) {
          return rawParts.join(" ");
        }
      }
    }
    return "";
  }

  // src/core/parser.ts
  function parsePenpotToIR(parsedFile) {
    const pages = parsedFile.pages.map((page) => parsePageToIR(page));
    return {
      name: parsedFile.name,
      pages,
      mediaAssets: parsedFile.mediaAssets
    };
  }
  function parsePageToIR(page) {
    const { shapes, rootShapes } = page;
    const children = [];
    let topLevelIds = rootShapes.length > 0 ? rootShapes : Object.keys(shapes).filter((id) => {
      const s = shapes[id];
      return !s.parentId || s.parentId === "00000000-0000-0000-0000-000000000000";
    });
    for (const shapeId of topLevelIds) {
      const rawShape = shapes[shapeId];
      if (!rawShape) continue;
      const parsedNode = parseShapeToIR(rawShape, shapes, 0, 0);
      if (parsedNode) {
        children.push(parsedNode);
      }
    }
    return {
      id: page.id,
      name: page.name,
      index: page.index,
      children
    };
  }
  function parseShapeToIR(raw, shapesMap, parentOriginX, parentOriginY) {
    const localX = (raw.x ?? (raw.type === "path" ? 0 : raw.selrect?.x ?? 0)) - parentOriginX;
    const localY = (raw.y ?? (raw.type === "path" ? 0 : raw.selrect?.y ?? 0)) - parentOriginY;
    const width = Math.max(0.01, raw.width ?? raw.selrect?.width ?? 100);
    const height = Math.max(0.01, raw.height ?? raw.selrect?.height ?? 100);
    const effects = parseEffects(raw);
    const interactions = parseInteractions(raw.interactions);
    const layoutPositioning = raw.layoutItemAbsolute === true ? "ABSOLUTE" : "AUTO";
    const layoutAlign = raw.layoutItemAlignSelf === "stretch" ? "STRETCH" : "INHERIT";
    const layoutGrow = raw.layoutItemHSizing === "fill" || raw.layoutItemVSizing === "fill" || typeof raw.layoutItemGrow === "number" && raw.layoutItemGrow > 0 ? 1 : 0;
    const baseProps = {
      id: raw.id,
      name: raw.name || "Layer",
      x: localX,
      y: localY,
      width,
      height,
      rotation: raw.rotation || 0,
      opacity: raw.opacity !== void 0 ? raw.opacity : 1,
      visible: raw.hidden !== true,
      locked: raw.locked === true,
      effects,
      interactions,
      layoutPositioning,
      layoutAlign,
      layoutGrow
    };
    const fills = parseFills(raw.fills);
    const strokes = parseStrokes(raw.strokes, raw.type);
    const cornerRadius = parseCornerRadius(raw);
    const type = raw.type || "rect";
    switch (type) {
      case "frame":
      case "component":
      case "instance": {
        const childNodes = [];
        const childIds = Array.isArray(raw.shapes) ? raw.shapes : [];
        const currentFrameAbsX = raw.x ?? 0;
        const currentFrameAbsY = raw.y ?? 0;
        for (const childId of childIds) {
          const childRaw = shapesMap[childId];
          if (childRaw) {
            const childNode = parseShapeToIR(childRaw, shapesMap, currentFrameAbsX, currentFrameAbsY);
            if (childNode) {
              childNodes.push(childNode);
            }
          }
        }
        const flexProps = parseFlexLayout(raw);
        const frameNode = {
          ...baseProps,
          type: "frame",
          fills,
          strokes,
          cornerRadius,
          children: childNodes,
          clipsContent: raw.hideFillOnExport !== true,
          ...flexProps
        };
        return frameNode;
      }
      case "rect": {
        const rectNode = {
          ...baseProps,
          type: "rectangle",
          fills,
          strokes,
          cornerRadius
        };
        return rectNode;
      }
      case "circle": {
        const circleNode = {
          ...baseProps,
          type: "ellipse",
          fills,
          strokes
        };
        return circleNode;
      }
      case "text": {
        const textMeta = extractTextMetadata(raw);
        const textFills = fills.length > 0 ? fills : textMeta.fills;
        const textNode = {
          ...baseProps,
          type: "text",
          characters: textMeta.characters,
          fontFamily: textMeta.fontFamily,
          fontSize: textMeta.fontSize,
          fontWeight: textMeta.fontWeight,
          fontStyle: textMeta.fontStyle,
          textAlignHorizontal: textMeta.textAlignHorizontal,
          textAlignVertical: textMeta.textAlignVertical,
          textAutoResize: textMeta.textAutoResize,
          fills: textFills,
          strokes,
          lineHeight: textMeta.lineHeight,
          letterSpacing: textMeta.letterSpacing
        };
        return textNode;
      }
      case "path": {
        const hasExplicitPosition = raw.x !== null && raw.x !== void 0;
        const offsetX = hasExplicitPosition ? 0 : parentOriginX;
        const offsetY = hasExplicitPosition ? 0 : parentOriginY;
        const pathData = convertPenpotPathToSvgString(raw.content, offsetX, offsetY);
        const windingRule = raw.svgAttrs?.fillRule === "evenodd" ? "evenodd" : "nonzero";
        const pathNode = {
          ...baseProps,
          x: hasExplicitPosition ? baseProps.x : 0,
          y: hasExplicitPosition ? baseProps.y : 0,
          // Since Penpot path content coordinates already bake in any shape rotation, reset rotation to 0 to avoid double-rotation
          rotation: hasExplicitPosition ? baseProps.rotation : 0,
          type: "path",
          pathData,
          windingRule,
          fills,
          strokes
        };
        return pathNode;
      }
      case "bool": {
        const childNodes = [];
        const childIds = Array.isArray(raw.shapes) ? raw.shapes : [];
        for (const childId of childIds) {
          const childRaw = shapesMap[childId];
          if (childRaw) {
            const childNode = parseShapeToIR(childRaw, shapesMap, parentOriginX, parentOriginY);
            if (childNode) {
              childNodes.push(childNode);
            }
          }
        }
        const boolType = raw.boolType || "union";
        const boolNode = {
          ...baseProps,
          type: "bool",
          boolType,
          children: childNodes,
          fills,
          strokes
        };
        return boolNode;
      }
      case "svg-raw": {
        const svgNode = {
          ...baseProps,
          type: "svg-raw",
          svgContent: typeof raw.content === "string" ? raw.content : ""
        };
        return svgNode;
      }
      case "group": {
        const childNodes = [];
        const childIds = Array.isArray(raw.shapes) ? raw.shapes : [];
        for (const childId of childIds) {
          const childRaw = shapesMap[childId];
          if (childRaw) {
            const childNode = parseShapeToIR(childRaw, shapesMap, parentOriginX, parentOriginY);
            if (childNode) {
              childNodes.push(childNode);
            }
          }
        }
        const groupNode = {
          ...baseProps,
          type: "group",
          children: childNodes
        };
        return groupNode;
      }
      default: {
        const rectFallback = {
          ...baseProps,
          type: "rectangle",
          name: `[${type}] ${raw.name}`,
          fills,
          strokes,
          cornerRadius
        };
        return rectFallback;
      }
    }
  }
  function parseFills(rawFills) {
    if (!Array.isArray(rawFills) || rawFills.length === 0) {
      return [];
    }
    const fills = [];
    for (const f of rawFills) {
      if (!f) continue;
      if (f.fillColorGradient) {
        const g = f.fillColorGradient;
        const stops = Array.isArray(g.stops) ? g.stops.map((s) => ({
          position: Math.max(0, Math.min(1, s.offset ?? 0)),
          color: hexToIRColor(s.color || "#000000", (s.opacity ?? 1) * (f.fillOpacity ?? 1))
        })) : [];
        if (g.type === "radial") {
          fills.push({
            type: "gradient-radial",
            startX: g.startX ?? 0.5,
            startY: g.startY ?? 0.5,
            endX: g.endX ?? 1,
            endY: g.endY ?? 1,
            stops,
            opacity: f.fillOpacity ?? 1,
            visible: f.hidden !== true
          });
        } else {
          fills.push({
            type: "gradient-linear",
            startX: g.startX ?? 0,
            startY: g.startY ?? 0.5,
            endX: g.endX ?? 1,
            endY: g.endY ?? 0.5,
            stops,
            opacity: f.fillOpacity ?? 1,
            visible: f.hidden !== true
          });
        }
      } else if (f.fillImage) {
        const img = f.fillImage;
        const imageId = img.id || img.mediaId || img.name;
        fills.push({
          type: "image",
          imageId,
          dataUri: img.dataUri,
          scaleMode: "FILL",
          opacity: f.fillOpacity ?? 1,
          visible: f.hidden !== true
        });
      } else if (f.fillColor) {
        fills.push({
          type: "solid",
          color: hexToIRColor(f.fillColor, f.fillOpacity ?? 1),
          visible: f.hidden !== true,
          opacity: f.fillOpacity ?? 1
        });
      }
    }
    return fills;
  }
  function parseEffects(raw) {
    const effects = [];
    if (Array.isArray(raw.shadow)) {
      for (const sh of raw.shadow) {
        if (!sh) continue;
        const isInner = sh.style === "inner-shadow" || sh.style === "inner";
        const colorVal = typeof sh.color === "object" && sh.color ? sh.color.color : typeof sh.color === "string" ? sh.color : "#000000";
        const opacityVal = typeof sh.color === "object" && sh.color ? sh.color.opacity ?? 1 : 1;
        const color = hexToIRColor(colorVal, opacityVal);
        if (isInner) {
          effects.push({
            type: "INNER_SHADOW",
            color,
            offset: { x: sh.offsetX ?? 0, y: sh.offsetY ?? 0 },
            radius: Math.max(0, sh.blur ?? 0),
            spread: sh.spread ?? 0,
            visible: sh.hidden !== true
          });
        } else {
          effects.push({
            type: "DROP_SHADOW",
            color,
            offset: { x: sh.offsetX ?? 0, y: sh.offsetY ?? 0 },
            radius: Math.max(0, sh.blur ?? 0),
            spread: sh.spread ?? 0,
            visible: sh.hidden !== true
          });
        }
      }
    }
    if (raw.blur) {
      const b = raw.blur;
      const isBackground = b.type === "background-blur";
      const radius = typeof b === "number" ? b : b.value ?? b.radius ?? 0;
      const visible = b.hidden !== true;
      if (radius > 0) {
        if (isBackground) {
          effects.push({
            type: "BACKGROUND_BLUR",
            radius,
            visible
          });
        } else {
          effects.push({
            type: "LAYER_BLUR",
            radius,
            visible
          });
        }
      }
    }
    return effects;
  }
  function parseStrokes(rawStrokes, shapeType) {
    if (!Array.isArray(rawStrokes) || rawStrokes.length === 0) {
      return [];
    }
    const strokes = [];
    for (const s of rawStrokes) {
      if (!s || !s.strokeColor) continue;
      let alignment;
      if (s.strokeAlignment === "inner") {
        alignment = "INSIDE";
      } else if (s.strokeAlignment === "outer") {
        alignment = "OUTSIDE";
      } else if (s.strokeAlignment === "center") {
        alignment = "CENTER";
      } else {
        alignment = shapeType === "path" ? "CENTER" : "INSIDE";
      }
      let style = "solid";
      if (s.strokeStyle === "dashed") style = "dashed";
      else if (s.strokeStyle === "dotted") style = "dotted";
      strokes.push({
        color: hexToIRColor(s.strokeColor, s.strokeOpacity ?? 1),
        width: typeof s.strokeWidth === "number" ? s.strokeWidth : 1,
        alignment,
        style
      });
    }
    return strokes;
  }
  function parseCornerRadius(raw) {
    return {
      topLeft: raw.r1 || 0,
      topRight: raw.r2 || 0,
      bottomRight: raw.r3 || 0,
      bottomLeft: raw.r4 || 0
    };
  }
  function parseLineHeightToPx(val, fontSize) {
    if (val === void 0 || val === null || val === "normal") return void 0;
    if (typeof val === "number") {
      if (val <= 3 && val > 0) return val * fontSize;
      return val;
    }
    if (typeof val === "string") {
      const clean = val.trim().toLowerCase();
      if (clean.endsWith("%")) {
        const pct = parseFloat(clean);
        return Number.isNaN(pct) ? void 0 : pct / 100 * fontSize;
      }
      if (clean.endsWith("px")) {
        const px = parseFloat(clean);
        return Number.isNaN(px) ? void 0 : px;
      }
      const num = parseFloat(clean);
      if (!Number.isNaN(num)) {
        return num <= 3 && num > 0 ? num * fontSize : num;
      }
    }
    return void 0;
  }
  function extractTextMetadata(raw) {
    let characters = typeof raw.characters === "string" ? raw.characters : "";
    let fontFamily = raw.fontFamily || "";
    let fontSize = raw.fontSize ? parseDimension(raw.fontSize) : 14;
    let fontWeight = raw.fontWeight ? String(raw.fontWeight) : "400";
    let fontStyle = raw.fontStyle === "italic" ? "italic" : "normal";
    let textAlignHorizontal = "LEFT";
    let textAlignVertical = "TOP";
    let fills = [];
    let lineHeight = parseLineHeightToPx(raw.lineHeight, fontSize);
    let letterSpacing = raw.letterSpacing ? parseDimension(raw.letterSpacing) : void 0;
    const hAlign = (raw.textAlign || raw.align || "").toLowerCase();
    if (hAlign === "center") textAlignHorizontal = "CENTER";
    else if (hAlign === "right") textAlignHorizontal = "RIGHT";
    else if (hAlign === "justify") textAlignHorizontal = "JUSTIFIED";
    const vAlign = (raw.verticalAlign || "").toLowerCase();
    if (vAlign === "center") textAlignVertical = "CENTER";
    else if (vAlign === "bottom") textAlignVertical = "BOTTOM";
    if (raw.content && raw.content.children) {
      const paragraphs = [];
      traverseContentTree(raw.content.children, {
        onTextNode: (node) => {
          if (!fontFamily && node.fontFamily) fontFamily = node.fontFamily;
          if (fontSize === 14 && node.fontSize) fontSize = parseDimension(node.fontSize);
          if (fontWeight === "400" && node.fontWeight) fontWeight = String(node.fontWeight);
          if (node.fontStyle === "italic") fontStyle = "italic";
          if (fills.length === 0 && node.fills) fills = parseFills(node.fills);
          if (!lineHeight && node.lineHeight) lineHeight = parseLineHeightToPx(node.lineHeight, fontSize);
          if (!letterSpacing && node.letterSpacing) letterSpacing = parseDimension(node.letterSpacing);
        },
        onParagraph: (paraText) => {
          paragraphs.push(paraText);
        }
      });
      if (!characters && paragraphs.length > 0) {
        characters = paragraphs.join("\n");
      }
    }
    if (!fontFamily) fontFamily = "Inter";
    let textAutoResize = "WIDTH_AND_HEIGHT";
    const hasSubstantialHeight = raw.height && raw.height > fontSize * 1.4;
    const isVerticallyCentered = textAlignVertical === "CENTER" || textAlignVertical === "BOTTOM";
    if (raw.growType === "fixed") {
      textAutoResize = "NONE";
    } else if (raw.growType === "auto-height") {
      textAutoResize = "HEIGHT";
    } else if (raw.growType === "auto-width") {
      if (hasSubstantialHeight && isVerticallyCentered) {
        textAutoResize = "NONE";
      } else {
        textAutoResize = "WIDTH_AND_HEIGHT";
      }
    } else {
      if (hasSubstantialHeight && isVerticallyCentered) {
        textAutoResize = "NONE";
      } else if (raw.width && raw.width > 0 && raw.height && raw.height > 0) {
        textAutoResize = "HEIGHT";
      }
    }
    return {
      characters,
      fontFamily,
      fontSize,
      fontWeight,
      fontStyle,
      textAlignHorizontal,
      textAlignVertical,
      textAutoResize,
      fills,
      lineHeight,
      letterSpacing
    };
  }
  function traverseContentTree(children, callbacks) {
    for (const item of children) {
      if (!item) continue;
      if (item.type === "paragraph") {
        const paraTextPieces = [];
        if (Array.isArray(item.children)) {
          for (const child of item.children) {
            if (child && child.text !== void 0) {
              paraTextPieces.push(String(child.text));
              callbacks.onTextNode(child);
            }
          }
        }
        callbacks.onParagraph(paraTextPieces.join(""));
      } else if (item.children && Array.isArray(item.children)) {
        traverseContentTree(item.children, callbacks);
      }
    }
  }
  function parseDimension(val) {
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const parsed = parseFloat(val.replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(parsed)) return parsed;
    }
    return 14;
  }
  function parseFlexLayout(raw) {
    if (raw.layout !== "flex") {
      return {
        layout: "none",
        layoutMode: "NONE"
      };
    }
    const isRow = !raw.layoutFlexDir || raw.layoutFlexDir.startsWith("row");
    const layoutMode = isRow ? "HORIZONTAL" : "VERTICAL";
    const layoutWrap = raw.layoutWrapType === "wrap" ? "WRAP" : "NO_WRAP";
    let primaryAxisAlignItems = "MIN";
    const jc = (raw.layoutJustifyContent || "").toLowerCase();
    if (jc === "center") primaryAxisAlignItems = "CENTER";
    else if (jc === "end" || jc === "flex-end") primaryAxisAlignItems = "MAX";
    else if (jc === "space-between" || jc === "space-around" || jc === "space-evenly") primaryAxisAlignItems = "SPACE_BETWEEN";
    let counterAxisAlignItems = "MIN";
    const ai = (raw.layoutAlignItems || "").toLowerCase();
    if (ai === "center") counterAxisAlignItems = "CENTER";
    else if (ai === "end" || ai === "flex-end") counterAxisAlignItems = "MAX";
    else if (ai === "baseline") counterAxisAlignItems = "BASELINE";
    const rowGap = typeof raw.layoutGap?.rowGap === "number" ? raw.layoutGap.rowGap : typeof raw.rowGap === "number" ? raw.rowGap : 0;
    const colGap = typeof raw.layoutGap?.columnGap === "number" ? raw.layoutGap.columnGap : typeof raw.columnGap === "number" ? raw.columnGap : 0;
    const itemSpacing = isRow ? colGap || rowGap || 0 : rowGap || colGap || 0;
    const counterAxisSpacing = isRow ? rowGap || 0 : colGap || 0;
    const p = raw.layoutPadding || {};
    const paddingTop = typeof p.p1 === "number" ? p.p1 : typeof raw.p1 === "number" ? raw.p1 : 0;
    const paddingRight = typeof p.p2 === "number" ? p.p2 : typeof raw.p2 === "number" ? raw.p2 : 0;
    const paddingBottom = typeof p.p3 === "number" ? p.p3 : typeof raw.p3 === "number" ? raw.p3 : 0;
    const paddingLeft = typeof p.p4 === "number" ? p.p4 : typeof raw.p4 === "number" ? raw.p4 : 0;
    let primaryAxisSizingMode = "FIXED";
    let counterAxisSizingMode = "FIXED";
    if (isRow) {
      if (raw.layoutItemHSizing === "auto") primaryAxisSizingMode = "AUTO";
      if (raw.layoutItemVSizing === "auto") counterAxisSizingMode = "AUTO";
    } else {
      if (raw.layoutItemVSizing === "auto") primaryAxisSizingMode = "AUTO";
      if (raw.layoutItemHSizing === "auto") counterAxisSizingMode = "AUTO";
    }
    return {
      layout: "flex",
      layoutMode,
      layoutWrap,
      primaryAxisAlignItems,
      counterAxisAlignItems,
      itemSpacing: Math.round(itemSpacing * 100) / 100,
      counterAxisSpacing: Math.round(counterAxisSpacing * 100) / 100,
      paddingTop: Math.round(paddingTop * 100) / 100,
      paddingRight: Math.round(paddingRight * 100) / 100,
      paddingBottom: Math.round(paddingBottom * 100) / 100,
      paddingLeft: Math.round(paddingLeft * 100) / 100,
      primaryAxisSizingMode,
      counterAxisSizingMode
    };
  }
  function parseInteractions(rawInteractions) {
    if (!Array.isArray(rawInteractions) || rawInteractions.length === 0) {
      return [];
    }
    const result = [];
    for (const it of rawInteractions) {
      if (!it) continue;
      let trigger = "ON_CLICK";
      const ev = (it.eventType || "").toLowerCase();
      if (ev === "hover" || ev === "mouse-enter") trigger = "ON_HOVER";
      else if (ev === "mouse-press" || ev === "press") trigger = "ON_PRESS";
      else if (ev === "drag") trigger = "ON_DRAG";
      else if (ev === "after-delay" || ev === "delay") trigger = "AFTER_TIMEOUT";
      let actionType = "NAVIGATE";
      const act = (it.actionType || "").toLowerCase();
      if (act === "open-overlay" || act === "toggle-overlay" || act === "overlay") {
        actionType = "OVERLAY";
      } else if (act === "back" || act === "close-overlay" || act === "prev-artboard" || act === "close") {
        actionType = "BACK";
      } else if (act === "url" || act === "open-url") {
        actionType = "URL";
      }
      result.push({
        trigger,
        timeout: it.timeout ?? (it.delay ? it.delay : void 0),
        actionType,
        destinationId: it.destination,
        url: it.url,
        preserveScroll: it.preserveScroll === true,
        transition: it.transition ? {
          type: it.transition.type === "smart" ? "SMART_ANIMATE" : "DISSOLVE",
          duration: (it.transition.duration ?? 300) / 1e3
        } : void 0
      });
    }
    return result;
  }

  // src/core/font.ts
  function getFigmaFontCandidates(rawFamily, rawWeight, rawStyle) {
    const family = (rawFamily || "Inter").trim();
    const weight = String(rawWeight || "400").toLowerCase().trim();
    const isItalic = String(rawStyle || "").toLowerCase().includes("italic");
    const candidates = [];
    const add = (f, s) => {
      if (!candidates.some((c) => c.family === f && c.style === s)) {
        candidates.push({ family: f, style: s });
      }
    };
    let primaryStyle = "Regular";
    let alternateStyle = null;
    switch (weight) {
      case "100":
      case "thin":
        primaryStyle = isItalic ? "Thin Italic" : "Thin";
        break;
      case "200":
      case "extra-light":
      case "extralight":
        primaryStyle = isItalic ? "Extra Light Italic" : "Extra Light";
        alternateStyle = isItalic ? "ExtraLight Italic" : "ExtraLight";
        break;
      case "300":
      case "light":
        primaryStyle = isItalic ? "Light Italic" : "Light";
        break;
      case "500":
      case "medium":
        primaryStyle = isItalic ? "Medium Italic" : "Medium";
        break;
      case "600":
      case "semi-bold":
      case "semibold":
        primaryStyle = isItalic ? "Semi Bold Italic" : "Semi Bold";
        alternateStyle = isItalic ? "SemiBold Italic" : "SemiBold";
        break;
      case "700":
      case "bold":
        primaryStyle = isItalic ? "Bold Italic" : "Bold";
        break;
      case "800":
      case "extra-bold":
      case "extrabold":
        primaryStyle = isItalic ? "Extra Bold Italic" : "Extra Bold";
        alternateStyle = isItalic ? "ExtraBold Italic" : "ExtraBold";
        break;
      case "900":
      case "black":
        primaryStyle = isItalic ? "Black Italic" : "Black";
        break;
      case "400":
      case "normal":
      case "regular":
      default:
        primaryStyle = isItalic ? "Italic" : "Regular";
        break;
    }
    add(family, primaryStyle);
    if (alternateStyle) {
      add(family, alternateStyle);
    }
    add(family, isItalic ? "Italic" : "Regular");
    add("Inter", primaryStyle);
    add("Inter", "Regular");
    return candidates;
  }

  // src/renderer/figmaRenderer.ts
  var currentMediaAssets = {};
  var imageHashCache = /* @__PURE__ */ new Map();
  async function renderIRDocumentToFigma(doc, onProgress) {
    currentMediaAssets = doc.mediaAssets || {};
    imageHashCache.clear();
    const nodeMap = /* @__PURE__ */ new Map();
    const pendingInteractions = [];
    let nodesCreated = 0;
    let boardsCreated = 0;
    const warnings = [];
    const textLogs = [];
    const createdTopLevelNodes = [];
    let totalNodesToRender = 0;
    for (const page of doc.pages) {
      totalNodesToRender += countNodes(page.children);
    }
    let nodesRenderedSoFar = 0;
    for (let pageIdx = 0; pageIdx < doc.pages.length; pageIdx++) {
      const pageIR = doc.pages[pageIdx];
      let figmaPage;
      if (pageIdx === 0) {
        figmaPage = figma.currentPage;
        if (doc.pages.length > 1) {
          figmaPage.name = pageIR.name;
        }
      } else {
        figmaPage = figma.createPage();
        figmaPage.name = pageIR.name;
      }
      for (const childIR of pageIR.children) {
        onProgress?.(
          nodesRenderedSoFar,
          totalNodesToRender,
          `Rendering "${childIR.name}"...`
        );
        const figmaNode = await renderNodeAsync(childIR, figmaPage, warnings, textLogs, nodeMap, pendingInteractions);
        if (figmaNode) {
          figmaPage.appendChild(figmaNode);
          if (pageIdx === 0) {
            createdTopLevelNodes.push(figmaNode);
          }
          nodesCreated++;
          if (childIR.type === "frame") {
            boardsCreated++;
          }
        }
        nodesRenderedSoFar++;
      }
    }
    if (pendingInteractions.length > 0) {
      onProgress?.(
        totalNodesToRender,
        totalNodesToRender,
        `Connecting ${pendingInteractions.length} prototype interaction(s)...`
      );
      let interactionsConnected = 0;
      for (const item of pendingInteractions) {
        if ("setReactionsAsync" in item.figmaNode && Array.isArray(item.interactions)) {
          const figmaReactions = [];
          for (const it of item.interactions) {
            let trigger;
            if (it.trigger === "ON_HOVER") trigger = { type: "ON_HOVER" };
            else if (it.trigger === "ON_PRESS") trigger = { type: "ON_PRESS" };
            else if (it.trigger === "ON_DRAG") trigger = { type: "ON_DRAG" };
            else if (it.trigger === "AFTER_TIMEOUT") trigger = { type: "AFTER_TIMEOUT", timeout: it.timeout ?? 300 };
            else trigger = { type: "ON_CLICK" };
            let action = null;
            if (it.actionType === "BACK") {
              action = { type: "BACK" };
            } else if (it.actionType === "URL" && it.url) {
              action = { type: "URL", url: it.url, openInNewTab: true };
            } else if (it.actionType === "NAVIGATE" || it.actionType === "OVERLAY") {
              if (it.destinationId) {
                const targetNode = nodeMap.get(it.destinationId);
                if (targetNode) {
                  action = {
                    type: "NODE",
                    destinationId: targetNode.id,
                    navigation: it.actionType === "OVERLAY" ? "OVERLAY" : "NAVIGATE",
                    transition: it.transition ? {
                      type: it.transition.type,
                      easing: { type: "EASE_IN_AND_OUT" },
                      duration: it.transition.duration
                    } : null,
                    preserveScrollPosition: it.preserveScroll
                  };
                }
              }
            }
            if (action) {
              figmaReactions.push({ trigger, action, actions: [action] });
            }
          }
          if (figmaReactions.length > 0) {
            try {
              await item.figmaNode.setReactionsAsync(figmaReactions);
              interactionsConnected += figmaReactions.length;
            } catch (e) {
              console.warn(`[Penpot Importer] Failed to set reactions on "${item.figmaNode.name}":`, e.message);
              warnings.push(`Interaction error on "${item.figmaNode.name}": ${e.message}`);
            }
          }
        }
      }
      console.log(`[Penpot Importer] \u2713 Successfully connected ${interactionsConnected} prototype interaction(s)`);
    }
    if (createdTopLevelNodes.length > 0) {
      try {
        figma.currentPage.selection = createdTopLevelNodes;
        figma.viewport.scrollAndZoomIntoView(createdTopLevelNodes);
      } catch (e) {
        console.warn("[Penpot Importer] Could not zoom into view", e);
      }
    }
    return {
      nodesCreated,
      boardsCreated,
      warnings,
      textLogs
    };
  }
  function countNodes(nodes) {
    let count = 0;
    for (const n of nodes) {
      count++;
      if ("children" in n && Array.isArray(n.children)) {
        count += countNodes(n.children);
      }
    }
    return count;
  }
  async function renderNodeAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions) {
    let createdNode = null;
    switch (node.type) {
      case "frame":
        createdNode = await renderFrameAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
        break;
      case "rectangle":
        createdNode = renderRectangle(node);
        break;
      case "ellipse":
        createdNode = renderEllipse(node);
        break;
      case "text":
        createdNode = await renderTextAsync(node, warnings, textLogs);
        break;
      case "path":
        createdNode = renderPath(node, warnings);
        break;
      case "bool":
        createdNode = await renderBooleanAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
        break;
      case "svg-raw":
        createdNode = renderRawSvg(node, warnings);
        break;
      case "group":
        createdNode = await renderGroupAsync(node, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
        break;
      default:
        warnings.push(`Unsupported node type encountered: ${node.type}`);
        return null;
    }
    if (createdNode && node.id) {
      nodeMap.set(node.id, createdNode);
      if (node.interactions && node.interactions.length > 0) {
        pendingInteractions.push({ figmaNode: createdNode, interactions: node.interactions });
      }
    }
    return createdNode;
  }
  async function renderFrameAsync(ir, parentContainer, warnings, textLogs, nodeMap, pendingInteractions) {
    const frame = figma.createFrame();
    frame.name = ir.name;
    frame.resize(ir.width, ir.height);
    applyPositionAndRotation(frame, ir);
    frame.visible = ir.visible ?? true;
    frame.locked = ir.locked ?? false;
    frame.opacity = ir.opacity ?? 1;
    applyCornerRadius(frame, ir);
    applyFills(frame, ir.fills);
    applyStrokes(frame, ir.strokes);
    applyEffects(frame, ir.effects);
    const isAutoLayout = ir.layoutMode && ir.layoutMode !== "NONE";
    if (isAutoLayout) {
      frame.layoutMode = ir.layoutMode;
      frame.layoutWrap = ir.layoutWrap || "NO_WRAP";
      frame.primaryAxisAlignItems = ir.primaryAxisAlignItems || "MIN";
      frame.counterAxisAlignItems = ir.counterAxisAlignItems || "MIN";
      frame.itemSpacing = ir.itemSpacing || 0;
      if (frame.layoutWrap === "WRAP" && ir.counterAxisSpacing !== void 0) {
        frame.counterAxisSpacing = ir.counterAxisSpacing;
      }
      frame.paddingTop = ir.paddingTop || 0;
      frame.paddingRight = ir.paddingRight || 0;
      frame.paddingBottom = ir.paddingBottom || 0;
      frame.paddingLeft = ir.paddingLeft || 0;
      frame.primaryAxisSizingMode = ir.primaryAxisSizingMode || "FIXED";
      frame.counterAxisSizingMode = ir.counterAxisSizingMode || "FIXED";
    }
    for (const childIR of ir.children) {
      const childNode = await renderNodeAsync(childIR, frame, warnings, textLogs, nodeMap, pendingInteractions);
      if (childNode) {
        frame.appendChild(childNode);
        if (isAutoLayout) {
          if ("layoutPositioning" in childNode && childIR.layoutPositioning === "ABSOLUTE") {
            childNode.layoutPositioning = "ABSOLUTE";
            applyPositionAndRotation(childNode, childIR);
          } else {
            if ("layoutAlign" in childNode && childIR.layoutAlign) {
              childNode.layoutAlign = childIR.layoutAlign;
            }
            if ("layoutGrow" in childNode && typeof childIR.layoutGrow === "number") {
              childNode.layoutGrow = childIR.layoutGrow;
            }
          }
        }
      }
    }
    return frame;
  }
  function renderRectangle(ir) {
    const rect = figma.createRectangle();
    rect.name = ir.name;
    rect.resize(ir.width, ir.height);
    applyPositionAndRotation(rect, ir);
    rect.visible = ir.visible ?? true;
    rect.locked = ir.locked ?? false;
    rect.opacity = ir.opacity ?? 1;
    applyCornerRadius(rect, ir);
    applyFills(rect, ir.fills);
    applyStrokes(rect, ir.strokes);
    applyEffects(rect, ir.effects);
    return rect;
  }
  function renderEllipse(ir) {
    const ellipse = figma.createEllipse();
    ellipse.name = ir.name;
    ellipse.resize(ir.width, ir.height);
    applyPositionAndRotation(ellipse, ir);
    ellipse.visible = ir.visible ?? true;
    ellipse.locked = ir.locked ?? false;
    ellipse.opacity = ir.opacity ?? 1;
    applyFills(ellipse, ir.fills);
    applyStrokes(ellipse, ir.strokes);
    applyEffects(ellipse, ir.effects);
    return ellipse;
  }
  async function renderTextAsync(ir, warnings, textLogs) {
    const text = figma.createText();
    text.name = ir.name;
    text.visible = ir.visible ?? true;
    text.locked = ir.locked ?? false;
    text.opacity = ir.opacity ?? 1;
    const fontCandidates = getFigmaFontCandidates(ir.fontFamily, ir.fontWeight, ir.fontStyle);
    let loadedFont = null;
    for (const candidate of fontCandidates) {
      try {
        await figma.loadFontAsync(candidate);
        loadedFont = candidate;
        break;
      } catch {
      }
    }
    if (!loadedFont) {
      try {
        const defaultFont = { family: "Inter", style: "Regular" };
        await figma.loadFontAsync(defaultFont);
        loadedFont = defaultFont;
      } catch (e) {
        console.error("[Penpot Text Critical] Even Inter Regular failed to load!", e);
      }
    }
    const logEntry = `[Text "${ir.characters || "(empty)"}"] Font requested: "${ir.fontFamily}" (${ir.fontWeight}) -> Font loaded: "${loadedFont?.family} ${loadedFont?.style}"`;
    console.log(`[Penpot Importer] ${logEntry}`);
    textLogs.push(logEntry);
    if (loadedFont) {
      text.fontName = loadedFont;
      const chars = ir.characters ?? "";
      text.characters = chars;
      if (ir.fontSize && ir.fontSize > 0) {
        text.fontSize = ir.fontSize;
      }
      text.textAlignHorizontal = ir.textAlignHorizontal || "LEFT";
      text.textAlignVertical = ir.textAlignVertical || "TOP";
      if (ir.textAutoResize === "WIDTH_AND_HEIGHT") {
        text.textAutoResize = "WIDTH_AND_HEIGHT";
      } else if (ir.textAutoResize === "HEIGHT") {
        text.resize(ir.width, Math.max(1, ir.height));
        text.textAutoResize = "HEIGHT";
      } else {
        text.resize(ir.width, Math.max(1, ir.height));
        text.textAutoResize = "NONE";
      }
      if (ir.lineHeight && ir.lineHeight > 0) {
        text.lineHeight = { value: Math.round(ir.lineHeight * 10) / 10, unit: "PIXELS" };
      }
      if (ir.letterSpacing && ir.letterSpacing !== 0) {
        text.letterSpacing = { value: ir.letterSpacing, unit: "PIXELS" };
      }
    } else {
      warnings.push(`Could not load any font for text layer "${ir.name}".`);
    }
    applyPositionAndRotation(text, ir);
    applyFills(text, ir.fills);
    applyStrokes(text, ir.strokes);
    applyEffects(text, ir.effects);
    return text;
  }
  function renderPath(ir, warnings) {
    const vector = figma.createVector();
    vector.name = ir.name;
    if (ir.pathData && ir.pathData.trim().length > 0) {
      try {
        vector.vectorPaths = [
          {
            windingRule: ir.windingRule === "evenodd" ? "EVENODD" : "NONZERO",
            data: ir.pathData
          }
        ];
        console.log(`[Penpot Importer] \u2713 Set vectorPath for "${ir.name}" (${ir.pathData.length} chars)`);
      } catch (err) {
        console.warn(`[Penpot Importer] \u26A0\uFE0F Failed to set vectorPaths on "${ir.name}":`, err.message);
        warnings.push(`Vector path syntax warning on "${ir.name}": ${err.message}`);
      }
    } else {
      vector.resize(Math.max(0.01, ir.width), Math.max(0.01, ir.height));
    }
    applyPositionAndRotation(vector, ir);
    vector.visible = ir.visible ?? true;
    vector.locked = ir.locked ?? false;
    vector.opacity = ir.opacity ?? 1;
    applyFills(vector, ir.fills);
    applyStrokes(vector, ir.strokes);
    applyEffects(vector, ir.effects);
    const fillsEmpty = !Array.isArray(vector.fills) || vector.fills.length === 0;
    const strokesEmpty = !Array.isArray(vector.strokes) || vector.strokes.length === 0;
    if (fillsEmpty && strokesEmpty) {
      vector.fills = [{
        type: "SOLID",
        color: { r: 0.1, g: 0.1, b: 0.1 },
        opacity: 1
      }];
    }
    return vector;
  }
  async function renderBooleanAsync(ir, parentContainer, warnings, textLogs, nodeMap, pendingInteractions) {
    const renderedChildren = [];
    for (const childIR of ir.children) {
      const childNode = await renderNodeAsync(childIR, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
      if (childNode) {
        renderedChildren.push(childNode);
      }
    }
    if (renderedChildren.length === 0) {
      return null;
    }
    try {
      let boolOpNode;
      switch (ir.boolType) {
        case "difference":
          boolOpNode = figma.subtract(renderedChildren, parentContainer);
          break;
        case "intersection":
          boolOpNode = figma.intersect(renderedChildren, parentContainer);
          break;
        case "exclude":
          boolOpNode = figma.exclude(renderedChildren, parentContainer);
          break;
        case "union":
        default:
          boolOpNode = figma.union(renderedChildren, parentContainer);
          break;
      }
      boolOpNode.name = ir.name;
      boolOpNode.visible = ir.visible ?? true;
      boolOpNode.locked = ir.locked ?? false;
      boolOpNode.opacity = ir.opacity ?? 1;
      applyPositionAndRotation(boolOpNode, ir);
      applyFills(boolOpNode, ir.fills);
      applyStrokes(boolOpNode, ir.strokes);
      applyEffects(boolOpNode, ir.effects);
      return boolOpNode;
    } catch (err) {
      console.warn(`[Penpot Importer] Boolean operation "${ir.boolType}" failed for "${ir.name}":`, err.message);
      warnings.push(`Boolean operation "${ir.boolType}" on "${ir.name}" fell back to group: ${err.message}`);
      const group = figma.group(renderedChildren, parentContainer);
      group.name = ir.name;
      applyPositionAndRotation(group, ir);
      applyEffects(group, ir.effects);
      return group;
    }
  }
  function renderRawSvg(ir, warnings) {
    if (!ir.svgContent || ir.svgContent.trim().length === 0) {
      return null;
    }
    try {
      const node = figma.createNodeFromSvg(ir.svgContent);
      node.name = ir.name;
      node.x = ir.x;
      node.y = ir.y;
      node.visible = ir.visible ?? true;
      node.locked = ir.locked ?? false;
      node.opacity = ir.opacity ?? 1;
      return node;
    } catch (err) {
      console.warn(`[Penpot Importer] \u26A0\uFE0F Failed to create node from raw SVG for "${ir.name}":`, err.message);
      warnings.push(`Raw SVG import error on "${ir.name}": ${err.message}`);
      return null;
    }
  }
  async function renderGroupAsync(ir, parentContainer, warnings, textLogs, nodeMap, pendingInteractions) {
    const renderedChildren = [];
    for (const childIR of ir.children) {
      const childNode = await renderNodeAsync(childIR, parentContainer, warnings, textLogs, nodeMap, pendingInteractions);
      if (childNode) {
        renderedChildren.push(childNode);
      }
    }
    if (renderedChildren.length === 0) {
      return null;
    }
    const group = figma.group(renderedChildren, parentContainer);
    group.name = ir.name;
    group.visible = ir.visible ?? true;
    group.locked = ir.locked ?? false;
    group.opacity = ir.opacity ?? 1;
    applyEffects(group, ir.effects);
    return group;
  }
  function applyPositionAndRotation(node, ir) {
    const rotationDeg = ir.rotation || 0;
    if (Math.abs(rotationDeg) < 1e-3) {
      node.x = ir.x;
      node.y = ir.y;
      return;
    }
    const rad = rotationDeg * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = ir.x + ir.width / 2;
    const cy = ir.y + ir.height / 2;
    const a = cos;
    const c = -sin;
    const b = sin;
    const d = cos;
    const tx = cx - (cos * (ir.width / 2) - sin * (ir.height / 2));
    const ty = cy - (sin * (ir.width / 2) + cos * (ir.height / 2));
    try {
      node.relativeTransform = [
        [a, c, tx],
        [b, d, ty]
      ];
    } catch (e) {
      console.warn(`[Penpot Importer] Failed to set relativeTransform for "${node.name}":`, e);
      node.x = ir.x;
      node.y = ir.y;
      node.rotation = rotationDeg;
    }
  }
  function applyCornerRadius(figmaNode, ir) {
    if (!ir.cornerRadius) return;
    const { topLeft, topRight, bottomRight, bottomLeft } = ir.cornerRadius;
    if (topLeft === topRight && topRight === bottomRight && bottomRight === bottomLeft) {
      if ("cornerRadius" in figmaNode && typeof topLeft === "number") {
        figmaNode.cornerRadius = topLeft;
      }
    } else {
      if ("topLeftRadius" in figmaNode) {
        figmaNode.topLeftRadius = topLeft;
        figmaNode.topRightRadius = topRight;
        figmaNode.bottomRightRadius = bottomRight;
        figmaNode.bottomLeftRadius = bottomLeft;
      }
    }
  }
  function base64ToUint8Array(base64) {
    const cleanBase64 = base64.includes(",") ? base64.split(",")[1] : base64;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const lookup = new Uint8Array(256);
    for (let i = 0; i < chars.length; i++) {
      lookup[chars.charCodeAt(i)] = i;
    }
    const len = cleanBase64.length;
    let byteLen = Math.floor(len * 3 / 4);
    if (cleanBase64.endsWith("==")) byteLen -= 2;
    else if (cleanBase64.endsWith("=")) byteLen -= 1;
    const bytes = new Uint8Array(byteLen);
    let p = 0;
    for (let i = 0; i < len; i += 4) {
      const enc1 = lookup[cleanBase64.charCodeAt(i)];
      const enc2 = lookup[cleanBase64.charCodeAt(i + 1)];
      const enc3 = lookup[cleanBase64.charCodeAt(i + 2)];
      const enc4 = lookup[cleanBase64.charCodeAt(i + 3)];
      bytes[p++] = enc1 << 2 | enc2 >> 4;
      if (p < byteLen) bytes[p++] = (enc2 & 15) << 4 | enc3 >> 2;
      if (p < byteLen) bytes[p++] = (enc3 & 3) << 6 | enc4 & 63;
    }
    return bytes;
  }
  function calculateLinearGradientTransform(startX, startY, endX, endY) {
    const dx = endX - startX;
    const dy = endY - startY;
    const a = dx;
    const b = dy;
    const c = -dy;
    const d = dx;
    const tx = startX + 0.5 * dy;
    const ty = startY - 0.5 * dx;
    return [
      [a, c, tx],
      [b, d, ty]
    ];
  }
  function calculateRadialGradientTransform(startX, startY, endX, endY) {
    const dx = endX - startX;
    const dy = endY - startY;
    const a = 2 * dx;
    const b = 2 * dy;
    const c = -2 * dy;
    const d = 2 * dx;
    const tx = startX - dx + dy;
    const ty = startY - dy - dx;
    return [
      [a, c, tx],
      [b, d, ty]
    ];
  }
  function applyFills(figmaNode, fills) {
    if (!fills || fills.length === 0) {
      return;
    }
    const paints = [];
    for (const f of fills) {
      if (f.visible === false) continue;
      if (f.type === "solid") {
        paints.push({
          type: "SOLID",
          color: {
            r: f.color.r,
            g: f.color.g,
            b: f.color.b
          },
          opacity: f.color.a
        });
      } else if (f.type === "gradient-linear") {
        const gradientTransform = calculateLinearGradientTransform(
          f.startX,
          f.startY,
          f.endX,
          f.endY
        );
        const gradientStops = f.stops && f.stops.length > 0 ? f.stops.map((s) => ({
          position: s.position,
          color: { r: s.color.r, g: s.color.g, b: s.color.b, a: s.color.a }
        })) : [
          { position: 0, color: { r: 0, g: 0, b: 0, a: 1 } },
          { position: 1, color: { r: 1, g: 1, b: 1, a: 1 } }
        ];
        paints.push({
          type: "GRADIENT_LINEAR",
          gradientTransform,
          gradientStops,
          opacity: f.opacity ?? 1
        });
      } else if (f.type === "gradient-radial") {
        const gradientTransform = calculateRadialGradientTransform(
          f.startX,
          f.startY,
          f.endX,
          f.endY
        );
        const gradientStops = f.stops && f.stops.length > 0 ? f.stops.map((s) => ({
          position: s.position,
          color: { r: s.color.r, g: s.color.g, b: s.color.b, a: s.color.a }
        })) : [
          { position: 0, color: { r: 0, g: 0, b: 0, a: 1 } },
          { position: 1, color: { r: 1, g: 1, b: 1, a: 1 } }
        ];
        paints.push({
          type: "GRADIENT_RADIAL",
          gradientTransform,
          gradientStops,
          opacity: f.opacity ?? 1
        });
      } else if (f.type === "image") {
        const asset = currentMediaAssets[f.imageId || ""] || (f.dataUri ? { name: "image", type: "image/png", base64: f.dataUri } : null);
        if (asset && asset.base64) {
          try {
            let imageHash = imageHashCache.get(asset.base64);
            if (!imageHash) {
              const bytes = base64ToUint8Array(asset.base64);
              const image = figma.createImage(bytes);
              imageHash = image.hash;
              imageHashCache.set(asset.base64, imageHash);
            }
            paints.push({
              type: "IMAGE",
              scaleMode: f.scaleMode || "FILL",
              imageHash,
              opacity: f.opacity ?? 1
            });
          } catch (err) {
            console.warn(`[Penpot Importer] Failed to create image paint for "${f.imageId}":`, err.message);
            paints.push({
              type: "SOLID",
              color: { r: 0.9, g: 0.9, b: 0.9 },
              opacity: f.opacity ?? 1
            });
          }
        } else {
          paints.push({
            type: "SOLID",
            color: { r: 0.88, g: 0.88, b: 0.88 },
            opacity: f.opacity ?? 1
          });
        }
      }
    }
    if (paints.length > 0) {
      try {
        figmaNode.fills = paints;
      } catch (err) {
        console.warn(`[Penpot Importer] Failed to set fills on node:`, err.message);
      }
    }
  }
  function applyStrokes(figmaNode, strokes) {
    if (!strokes || strokes.length === 0) {
      return;
    }
    const paints = [];
    for (const s of strokes) {
      paints.push({
        type: "SOLID",
        color: {
          r: s.color.r,
          g: s.color.g,
          b: s.color.b
        },
        opacity: s.color.a
      });
    }
    if (paints.length > 0) {
      figmaNode.strokes = paints;
      figmaNode.strokeWeight = strokes[0].width;
      figmaNode.strokeAlign = strokes[0].alignment;
    }
  }
  function applyEffects(figmaNode, effects) {
    if (!effects || effects.length === 0) {
      return;
    }
    const figmaEffects = [];
    for (const eff of effects) {
      if (eff.visible === false) continue;
      if (eff.type === "DROP_SHADOW") {
        figmaEffects.push({
          type: "DROP_SHADOW",
          color: { r: eff.color.r, g: eff.color.g, b: eff.color.b, a: eff.color.a },
          offset: { x: eff.offset.x, y: eff.offset.y },
          radius: eff.radius,
          spread: eff.spread ?? 0,
          visible: true,
          blendMode: "NORMAL"
        });
      } else if (eff.type === "INNER_SHADOW") {
        figmaEffects.push({
          type: "INNER_SHADOW",
          color: { r: eff.color.r, g: eff.color.g, b: eff.color.b, a: eff.color.a },
          offset: { x: eff.offset.x, y: eff.offset.y },
          radius: eff.radius,
          spread: eff.spread ?? 0,
          visible: true,
          blendMode: "NORMAL"
        });
      } else if (eff.type === "LAYER_BLUR") {
        figmaEffects.push({
          type: "LAYER_BLUR",
          radius: eff.radius,
          visible: true,
          blurType: "NORMAL"
        });
      } else if (eff.type === "BACKGROUND_BLUR") {
        figmaEffects.push({
          type: "BACKGROUND_BLUR",
          radius: eff.radius,
          visible: true,
          blurType: "NORMAL"
        });
      }
    }
    if (figmaEffects.length > 0) {
      try {
        figmaNode.effects = figmaEffects;
      } catch {
        try {
          const fallbackEffects = figmaEffects.map((ef) => {
            if (ef.type === "DROP_SHADOW" || ef.type === "INNER_SHADOW") {
              const { spread, ...rest } = ef;
              return rest;
            }
            return ef;
          });
          figmaNode.effects = fallbackEffects;
        } catch (fallbackErr) {
          console.warn(`[Penpot Importer] Failed to apply effects on node:`, fallbackErr.message);
        }
      }
    }
  }

  // plugin-src/code.ts
  var BASE_WIDTH = 540;
  var BASE_HEIGHT = 580;
  figma.showUI(__html__, {
    width: BASE_WIDTH,
    height: BASE_HEIGHT,
    themeColors: true
  });
  figma.ui.onmessage = async (msg) => {
    try {
      if (msg.type === "UI_READY") {
        console.log("[Penpot Importer] UI is ready.");
        return;
      }
      if (msg.type === "RESIZE_WINDOW") {
        const { width = BASE_WIDTH, height = BASE_HEIGHT } = msg;
        figma.ui.resize(width, height);
        return;
      }
      if (msg.type === "START_IMPORT") {
        const { fileData } = msg;
        if (!fileData) {
          throw new Error("No file data received for import.");
        }
        console.log(`[Penpot Importer] Starting import for: "${fileData.name}"`);
        figma.ui.postMessage({
          type: "IMPORT_PROGRESS",
          current: 0,
          total: fileData.stats.boardCount || 1,
          message: "Building intermediate layer tree..."
        });
        const irDocument = parsePenpotToIR(fileData);
        console.log("[Penpot Importer] IR document created successfully with pages:", irDocument.pages.length);
        const result = await renderIRDocumentToFigma(irDocument, (current, total, message) => {
          figma.ui.postMessage({
            type: "IMPORT_PROGRESS",
            current,
            total,
            message
          });
        });
        console.log("====================================================");
        console.log("[Penpot Importer] IMPORT RESULTS:");
        console.log(` - Boards created: ${result.boardsCreated}`);
        console.log(` - Total layers created: ${result.nodesCreated}`);
        console.log(` - Warnings count: ${result.warnings.length}`);
        console.log(` - Text nodes processed: ${result.textLogs.length}`);
        console.log("--- TEXT LAYER LOGS ---");
        result.textLogs.forEach((l) => console.log(l));
        console.log("====================================================");
        figma.notify(
          `\u2713 Imported "${fileData.name}": ${result.boardsCreated} boards, ${result.nodesCreated} layers created!`,
          { timeout: 4e3 }
        );
        figma.ui.postMessage({
          type: "IMPORT_COMPLETE",
          stats: fileData.stats,
          warnings: result.warnings
        });
      }
    } catch (err) {
      console.error("[Penpot Importer Error]", err);
      figma.notify(`Import Error: ${err.message || err}`, { error: true });
      figma.ui.postMessage({
        type: "IMPORT_ERROR",
        error: err.message || "An unexpected error occurred during import."
      });
    }
  };
})();
