/* RAZZIA spelserver. Innehåller ws (MIT, © Einar Otto Stangvik, Arnout Kazemier, Luigi Pinca m.fl.), se docs/LICENSER.md */
import { createRequire as razziaRequire } from 'node:module'; const require = razziaRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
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

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list2, totalLength) {
      if (list2.length === 0) return EMPTY_BUFFER;
      if (list2.length === 1) return list2[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list2.length; i++) {
        const buf = list2[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list2, totalLength) {
      if (list2.length === 0) return EMPTY_BUFFER;
      if (list2.length === 1) {
        const buf = list2[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list2.length; i++) {
        const buf = list2[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job2) {
        this.jobs.push(job2);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job2 = this.jobs.shift();
          this.pending++;
          job2(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n3) {
        this._bufferedBytes -= n3;
        const head = this._buffers[this._headIndex];
        if (n3 === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n3);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n3 < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n3,
            head.length - n3
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n3);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n3));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n3);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n3);
        } else {
          dst = Buffer.allocUnsafe(n3);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n3;
          if (n3 >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n3), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n3,
              buf.length - n3
            );
          }
          n3 -= buf.length;
        } while (n3 > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num2 = buf.readUInt32BE(0);
        if (num2 > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num2 * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list2, cb) {
        if (list2.length === 2) {
          this._socket.cork();
          this._socket.write(list2[0]);
          this._socket.write(list2[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list2[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http2 = __require("http");
    var net = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http2.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish2() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http2 = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http2.createServer((req, res) => {
            const body = http2.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http2.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http2.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/server/main.ts
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

// ../../../../../../home/user/kalimera-meze-tapas/node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// src/shared/rng.ts
var Rng = class {
  s;
  constructor(seed) {
    this.s = seed | 0 || 1;
  }
  /** [0,1) */
  next() {
    this.s = this.s + 1831565813 | 0;
    let t = Math.imul(this.s ^ this.s >>> 15, 1 | this.s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  range(a, b) {
    return a + (b - a) * this.next();
  }
  int(a, b) {
    return Math.floor(this.range(a, b + 1));
  }
  chance(p) {
    return this.next() < p;
  }
  pick(a) {
    return a[Math.floor(this.next() * a.length)];
  }
  sign() {
    return this.next() < 0.5 ? -1 : 1;
  }
  /** Viktat val. */
  weighted(items) {
    let sum = 0;
    for (const i of items) sum += i.w;
    let r = this.next() * sum;
    for (const i of items) {
      r -= i.w;
      if (r <= 0) return i.v;
    }
    return items[items.length - 1].v;
  }
  shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  /** Ungefär normalfördelat, medel 0, std 1. */
  gauss() {
    return (this.next() + this.next() + this.next() + this.next() - 2) * 1.732;
  }
};
function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise2(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm2(x, y, oct, seed = 0) {
  let a = 0.5, s = 0, n3 = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x, y, seed + i * 17);
    n3 += a;
    x = x * 2.03 + 11.3;
    y = y * 2.03 - 7.7;
    a *= 0.5;
  }
  return s / n3;
}

// src/shared/math.ts
var TAU = Math.PI * 2;
var DEG = Math.PI / 180;
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
var lerp = (a, b, t) => a + (b - a) * t;
var smooth = (a, b, v) => {
  const t = sat((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}
var angleDiff = (from, to) => wrapAngle(to - from);
var dampAngle = (a, b, rate, dt) => a + angleDiff(a, b) * (1 - Math.exp(-rate * dt));
var dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
var v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
var fwdX = (yaw) => -Math.sin(yaw);
var fwdZ = (yaw) => -Math.cos(yaw);
var yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));
function dirFrom(yaw, pitch, out = v3()) {
  const cp = Math.cos(pitch);
  out.x = -Math.sin(yaw) * cp;
  out.y = Math.sin(pitch);
  out.z = -Math.cos(yaw) * cp;
  return out;
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? sat(((px - ax) * dx + (pz - az) * dz) / l2) : 0;
  return { d: Math.hypot(px - ax - dx * t, pz - az - dz * t), t };
}
function kr(n3) {
  const s = Math.round(Math.abs(n3)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (n3 < 0 ? "-" : "") + s + " kr";
}

// src/shared/data/look.ts
var FACE_KEYS = ["K\xE4kbredd", "Haka", "Kindben", "N\xE4sl\xE4ngd", "N\xE4sbredd", "L\xE4ppar", "\xD6gonstorlek", "\xD6gonlutning", "\xD6gonavst\xE5nd", "Panna", "\xD6ron", "Kinder"];
var SKIN = [16637135, 16174009, 15645347, 14854796, 13802618, 12552806, 11040339, 9462341, 7884857, 6504751, 5256231, 4139552];
var EYES = [["Isbl\xE5", 9422048], ["Bl\xE5", 4883640], ["Gr\xE5", 9082524], ["Gr\xF6n", 6986330], ["Hassel", 8151608], ["Brun", 6964262], ["M\xF6rkbrun", 3810328], ["B\xE4rnsten", 10512426], ["Violett", 9071296], ["R\xF6d", 11545130]];
var HAIR_COL = [["Svart", 1841694], ["M\xF6rkbrun", 3811360], ["Brun", 6044970], ["Kastanj", 8012328], ["R\xF6dl\xE4tt", 11884074], ["M\xF6rkblond", 10123856], ["Blond", 14201972], ["Platina", 15787208], ["Gr\xE5", 10132124], ["Vit", 15263980], ["Rosa", 15755944], ["Lila", 9063112], ["Bl\xE5", 3828448], ["Turkos", 2799792], ["Gr\xF6n", 4892746], ["R\xF6d", 13642292]];
var HAIR = ["Rakat", "Snagg", "Kort", "Sidbena", "Bak\xE5tslick", "Fade med toppar", "Hockeyfrilla", "Lugg", "Page", "L\xE5ngt", "H\xE4stsvans", "Knut", "Undercut", "Mohikan", "Afro", "Fl\xE4tor", "Lockigt", "Tv\xE5 knutar"];
var BROWS = ["Naturliga", "Tunna", "Buskiga", "Raka", "Slits", "Inga"];
var BEARD = ["Sl\xE4trakad", "Sk\xE4ggstubb", "Mustasch", "Bocksk\xE4gg", "Kort helsk\xE4gg", "L\xE5ngt helsk\xE4gg", "H\xE4stskomustasch", "Polisonger"];
var SCAR = ["Inget", "Genom \xF6gonbrynet", "\xD6ver kinden", "L\xE4ppen", "Pl\xE5ster p\xE5 n\xE4san", "Bl\xE5tira"];
var LID = ["Inget", "Eyeliner", "Sotad", "Rosa skugga", "Bl\xE5 skugga", "Guld", "Neongr\xF6n"];
var LIPS = [["Naturligt", -1], ["R\xF6d", 12592184], ["Plommon", 8006224], ["Rosa", 15231636], ["Svart", 1972768], ["Korall", 15757402], ["Brun", 9062970]];
var TAT_ZONE = ["Hals v\xE4nster", "Hals h\xF6ger", "Panna", "Under \xF6gat", "Kind", "Br\xF6st", "Mage", "Rygg", "V\xE4nster \xF6verarm", "V\xE4nster underarm", "H\xF6ger \xF6verarm", "H\xF6ger underarm", "H\xE4nder", "V\xE4nster l\xE5r", "H\xF6ger l\xE5r", "Vader"];
var TAT = ["Egen text", "Dalah\xE4st", "Runor", "Ankare", "Svala", "Ros", "D\xF6dskalle", "Tribal", "Orm", "Dolk", "Hj\xE4rta MORSAN", "\xC4lg", "T\xE5rar", "Krona", "Spindeln\xE4t", "Stj\xE4rna", "Korpen", "V\xE5g", "Geometriskt", "Tigerr\xE4nder", "Midnattssol", "T\xE4rningar"];
var TAT_COL = [["Svart", 2042416], ["R\xF6d", 11019820], ["Bl\xE5", 2775706], ["Gr\xF6n", 3111498], ["Vit", 15789284], ["UV-rosa", 16730800]];
var NECK = ["Inget", "Tunn kedja", "Tjock kedja", "Kubansk l\xE4nk", "H\xE4nge: hammare", "H\xE4nge: kors", "P\xE4rlor", "Hundbrickor", "Choker", "Tre kedjor"];
var EAR = ["Inget", "Stift", "Ring", "Stora ringar", "Kors", "Tunnel", "Flera stift"];
var RING = ["Inget", "En ring", "Signetring", "Alla fingrar"];
var WRIST = ["Inget", "Klocka", "Guldklocka", "Armband", "Klocka och armband", "L\xE4derrem"];
var GRILL = ["Inget", "Guldtand", "Grillz"];
var PIERCE = ["Inget", "N\xE4sring", "Septum", "\xD6gonbryn", "L\xE4pp", "Allt"];
var METAL = [["Guld", 15775802], ["Silver", 14212836], ["Ros\xE9guld", 14719616], ["Svart", 2763824]];
var TOP = ["Bar \xF6verkropp", "T-shirt", "Linne", "L\xE5ng\xE4rmad", "Hoodie", "Skjorta", "Stickad tr\xF6ja", "Hockeytr\xF6ja", "Mesh", "Polo"];
var TOP_P = ["Enf\xE4rgad", "R\xE4nder", "Rutigt", "Tryck: RAZZIA", "Tryck: \xE4lg", "Tryck: 08", "Batik", "Kamouflage", "Blixt", "Tv\xE5f\xE4rgad"];
var JACK = ["Ingen", "Bomberjacka", "Skinnjacka", "Dunjacka", "Tr\xE4ningsjacka", "Jeansjacka", "Trenchcoat", "Dunv\xE4st", "Kavaj"];
var LEG = ["Jeans", "Mjukisbyxor", "Cargobyxor", "Kostymbyxor", "Shorts", "Tr\xE4ningsbyxor", "Kjol", "L\xE4derbyxor", "Slitna jeans"];
var SHOE = ["Sneakers", "H\xF6ga sneakers", "K\xE4ngor", "Tofflor", "L\xE5gskor", "Tr\xE4skor", "Gummist\xF6vlar", "H\xF6ga st\xF6vlar"];
var HAT = ["Ingen", "M\xF6ssa", "Keps", "Bakv\xE4nd keps", "Fiskarhatt", "Bandana", "Lusekofta-m\xF6ssa", "H\xF6rlurar", "Flatkeps", "Cowboyhatt"];
var GLASS = ["Inga", "Solglas\xF6gon", "Pilotglas\xF6gon", "Runda", "L\xE4sglas\xF6gon", "Snabba brillor", "Skidglas\xF6gon"];
var GLOVE = ["Inga", "L\xE4derhandskar", "Fingerl\xF6sa", "Arbetshandskar"];
var MASK = ["Svart r\xE5narluva", "D\xF6dskalle", "Tomte", "\xC4lgmask", "Hockeymask", "Clown", "Bandana", "Gris"];
var UNI = ["Uniforms\xADskjorta", "Taktisk tr\xF6ja", "Uniforms\xADjacka", "Regnjacka med reflex", "Civil spanare"];
var UHAT = ["Ingen", "B\xE5tm\xF6ssa", "Sk\xE4rmm\xF6ssa", "Keps POLIS", "Taktisk hj\xE4lm", "M\xF6ssa"];
var COL = [["Svart", 2303275], ["Vit", 15921128], ["Gr\xE5", 9212054], ["Marin", 2570586], ["Bl\xE5", 3828928], ["Ljusbl\xE5", 9091296], ["R\xF6d", 13120058], ["Vinr\xF6d", 8004662], ["Orange", 15234604], ["Gul", 15778364], ["Gr\xF6n", 4164180], ["Oliv", 6975556], ["Turkos", 3123368], ["Lila", 8014520], ["Rosa", 15764148], ["Beige", 13810324], ["Brun", 7227954], ["Neongr\xF6n", 11071548], ["Neonrosa", 16727972], ["Denim", 4876432]];
var DEFAULT_LOOK = { sex: 0, h: 0, w: 0, m: 0, hip: 0, sho: 0, skin: 2, face: FACE_KEYS.map(() => 0), eye: 1, hair: 5, hc: 2, hc2: -1, brow: 0, beard: 1, freck: 0, age: 0, scar: 0, lid: 0, lip: 0, blush: 0, tat: [], neck: 1, ear: 0, ring: 0, wrist: 1, grill: 0, pierce: 0, jm: 0, top: 4, topC: 0, topP: 0, jack: 1, jackC: 11, leg: 0, legC: 19, shoe: 0, shoeC: 1, hat: 0, hatC: 0, glass: 0, glove: 0, mask: 0, uni: 1, uhat: 3, ublue: 0 };
var START_LOOK = { ...DEFAULT_LOOK, m: 0.3, sho: 0.25, skin: 3, face: [0.25, 0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, -0.3], hair: 3, hc: 1, beard: 4, scar: 1, tat: [{ z: 0, d: 5, c: 0 }, { z: 1, d: 9, c: 0 }], neck: 2, ear: 1, wrist: 2, leg: 8, legC: 0, shoe: 1 };
var LIM = [["skin", SKIN.length], ["eye", EYES.length], ["hair", HAIR.length], ["hc", HAIR_COL.length], ["brow", BROWS.length], ["beard", BEARD.length], ["scar", SCAR.length], ["lid", LID.length], ["lip", LIPS.length], ["neck", NECK.length], ["ear", EAR.length], ["ring", RING.length], ["wrist", WRIST.length], ["grill", GRILL.length], ["pierce", PIERCE.length], ["jm", METAL.length], ["top", TOP.length], ["topC", COL.length], ["topP", TOP_P.length], ["jack", JACK.length], ["jackC", COL.length], ["leg", LEG.length], ["legC", COL.length], ["shoe", SHOE.length], ["shoeC", COL.length], ["hat", HAT.length], ["hatC", COL.length], ["glass", GLASS.length], ["glove", GLOVE.length], ["mask", MASK.length], ["uni", UNI.length], ["uhat", UHAT.length], ["ublue", 3]];
var SL = ["h", "w", "m", "hip", "sho"];
var U = ["freck", "age", "blush"];
var cleanText = (s, n3) => String(s ?? "").replace(/[^\p{L}\p{N} .,!?'&+*#-]/gu, "").slice(0, n3).trim();
function sanitizeLook(v) {
  const s = v && typeof v === "object" ? v : {};
  const o2 = structuredClone(DEFAULT_LOOK);
  const num2 = (x, d) => typeof x === "number" && Number.isFinite(x) ? x : d;
  o2.sex = s.sex === 1 ? 1 : 0;
  for (const [k, n3] of LIM) o2[k] = clamp(Math.floor(num2(s[k], o2[k])), 0, n3 - 1);
  for (const k of SL) o2[k] = clamp(num2(s[k], 0), -1, 1);
  for (const k of U) o2[k] = clamp(num2(s[k], 0), 0, 1);
  o2.hc2 = clamp(Math.floor(num2(s.hc2, -1)), -1, HAIR_COL.length - 1);
  o2.face = FACE_KEYS.map((_, i) => clamp(num2(s.face?.[i], 0), -1, 1));
  o2.tat = (Array.isArray(s.tat) ? s.tat : []).slice(0, 10).map((t) => ({ z: clamp(Math.floor(num2(t?.z, 0)), 0, TAT_ZONE.length - 1), d: clamp(Math.floor(num2(t?.d, 0)), 0, TAT.length - 1), c: clamp(Math.floor(num2(t?.c, 0)), 0, TAT_COL.length - 1), ...t?.t ? { t: cleanText(t.t, 12) } : {} }));
  return o2;
}
var PLAGG = ["top", "topC", "topP", "jack", "jackC", "leg", "legC", "shoe", "shoeC", "hat", "hatC", "glass", "glove"];
var UNIFORM = ["uni", "uhat", "ublue"];
var STILAR = [
  { n: "Turisten", p: [1, 12, 6, 0, 0, 4, 15, 3, 16, 4, 15, 1, 0] },
  { n: "Bygget", p: [3, 2, 0, 7, 8, 2, 3, 2, 16, 2, 9, 0, 3] },
  { n: "Kontoret", p: [5, 1, 0, 8, 3, 3, 3, 4, 0, 0, 0, 4, 0] },
  { n: "Joggaren", p: [1, 17, 0, 4, 4, 5, 0, 0, 1, 7, 0, 5, 0] },
  { n: "Fiskaren", p: [6, 15, 1, 0, 0, 2, 11, 6, 9, 1, 6, 0, 0] },
  { n: "Raggaren", p: [1, 1, 0, 2, 0, 8, 19, 2, 0, 0, 0, 2, 2] },
  { n: "Fj\xE4llet", p: [6, 6, 1, 3, 12, 1, 2, 2, 16, 6, 6, 0, 1] },
  { n: "Hockeyfan", p: [7, 4, 9, 0, 0, 0, 3, 1, 0, 3, 9, 0, 0] },
  { n: "Klubben", p: [1, 13, 8, 1, 18, 7, 0, 7, 0, 0, 0, 5, 0] },
  { n: "Antikvariatet", p: [5, 5, 2, 0, 0, 3, 16, 4, 16, 8, 2, 3, 0] },
  { n: "Detektiven", p: [9, 0, 0, 6, 15, 3, 2, 4, 16, 8, 16, 0, 1] },
  { n: "Countrykv\xE4ll", p: [5, 6, 2, 5, 19, 0, 19, 2, 16, 9, 16, 0, 0] }
];
var kladsel = (L, cop = false) => (cop ? UNIFORM : PLAGG).map((k) => L[k]);
function kladOm(L, p, cop = false) {
  const o2 = { ...L };
  (cop ? UNIFORM : PLAGG).forEach((k, i) => {
    if (typeof p[i] === "number") o2[k] = p[i];
  });
  return sanitizeLook(o2);
}
function beskriv(L) {
  const f = (c) => ` (${COL[c][0].toLowerCase()})`, s = [L.jack ? JACK[L.jack] + f(L.jackC) : TOP[L.top] + (L.top ? f(L.topC) : ""), LEG[L.leg] + f(L.legC), ...L.hat ? [HAT[L.hat]] : []];
  return s.map((q, i) => i ? q.toLowerCase() : q).join(", ");
}
function randomLook(seed, plain = false) {
  const r = new Rng(seed), L = structuredClone(DEFAULT_LOOK);
  L.sex = r.chance(0.5) ? 1 : 0;
  for (const k of SL) L[k] = clamp(r.gauss() * 0.42, -1, 1);
  L.face = FACE_KEYS.map(() => clamp(r.gauss() * 0.45, -1, 1));
  L.skin = r.weighted([{ w: 3, v: 0 }, { w: 4, v: 1 }, { w: 4, v: 2 }, { w: 3, v: 3 }, { w: 2, v: 4 }, { w: 2, v: 5 }, { w: 1.5, v: 6 }, { w: 1.5, v: 7 }, { w: 1.2, v: 8 }, { w: 1.2, v: 9 }, { w: 1, v: 10 }, { w: 0.8, v: 11 }]);
  L.eye = L.skin > 5 ? r.pick([4, 5, 6, 6, 5]) : r.pick([0, 1, 1, 2, 3, 4, 5]);
  L.hc = L.skin > 5 ? r.pick([0, 0, 1, 2]) : r.pick([0, 1, 2, 3, 4, 5, 6, 6, 7]);
  if (!plain && r.chance(0.12)) L.hc = r.int(10, 15);
  L.hc2 = !plain && r.chance(0.12) ? r.int(6, 15) : -1;
  L.hair = L.sex ? r.pick([7, 8, 9, 9, 10, 10, 11, 12, 14, 15, 16, 17, 2]) : r.pick([0, 1, 2, 2, 3, 4, 5, 5, 6, 11, 12, 13, 14, 15, 16]);
  L.brow = r.pick([0, 0, 0, 1, 2, 3, 4]);
  L.beard = L.sex ? 0 : r.pick([0, 0, 1, 1, 2, 3, 4, 5, 6, 7]);
  L.freck = r.chance(0.3) ? r.range(0.3, 1) : 0;
  L.age = r.chance(0.4) ? r.range(0.2, 0.9) : 0;
  L.scar = r.chance(plain ? 0.05 : 0.22) ? r.int(1, 5) : 0;
  if (L.sex) {
    L.lid = r.chance(0.6) ? r.int(1, plain ? 2 : 6) : 0;
    L.lip = r.chance(0.55) ? r.int(1, 6) : 0;
    L.blush = r.chance(0.4) ? r.range(0.3, 0.8) : 0;
  }
  const nT = plain ? r.chance(0.2) ? 1 : 0 : r.pick([0, 1, 2, 3, 4]);
  const zs = r.shuffle([0, 1, 5, 7, 8, 9, 10, 11, 12, 3]);
  L.tat = Array.from({ length: nT }, (_, i) => ({ z: zs[i], d: r.int(1, TAT.length - 1), c: r.chance(0.8) ? 0 : r.int(1, 3) }));
  const j = (n3, p) => r.chance(p) ? r.int(1, n3 - 1) : 0;
  L.neck = j(NECK.length, plain ? 0.2 : 0.55);
  L.ear = j(EAR.length, L.sex ? 0.6 : 0.25);
  L.ring = j(RING.length, 0.3);
  L.wrist = j(WRIST.length, 0.5);
  L.grill = plain ? 0 : j(GRILL.length, 0.12);
  L.pierce = plain ? 0 : j(PIERCE.length, 0.15);
  L.jm = r.pick([0, 0, 1, 1, 2]);
  L.top = r.pick(plain ? [1, 1, 3, 4, 4, 5, 6, 7, 9] : [1, 1, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9]);
  L.topC = r.int(0, 16);
  L.topP = r.chance(0.5) ? 0 : r.int(1, TOP_P.length - 1);
  L.jack = r.chance(L.top === 2 || L.top === 8 ? 0.25 : 0.55) ? r.int(1, JACK.length - 1) : 0;
  L.jackC = r.pick([0, 2, 3, 7, 10, 11, 15, 16, 19, 6]);
  L.leg = r.pick(L.sex ? [0, 0, 1, 2, 5, 6, 7, 8] : [0, 0, 1, 2, 3, 5, 8]);
  L.legC = L.leg === 0 || L.leg === 8 ? r.pick([19, 19, 0, 3]) : r.pick([0, 2, 3, 11, 15, 16]);
  L.shoe = r.pick([0, 0, 1, 2, 4, 2]);
  L.shoeC = r.pick([0, 1, 1, 2, 16, 6]);
  L.hat = r.chance(0.35) ? r.int(1, HAT.length - 1) : 0;
  L.hatC = r.int(0, 16);
  L.glass = r.chance(0.2) ? r.int(1, GLASS.length - 1) : 0;
  L.glove = r.chance(0.1) ? r.int(1, 3) : 0;
  L.mask = r.int(0, MASK.length - 1);
  L.uni = r.pick([0, 1, 1, 2, 3]);
  L.uhat = r.pick([1, 2, 3, 3, 4, 0]);
  L.ublue = r.int(0, 2);
  return L;
}

// src/shared/net/proto.ts
var PROTO = 14;
var AF = { mask: 1, vest: 2, vest2: 4, bag: 8, hands: 16, stun: 32, lamp: 64, aim: 128, rel: 256, air: 512, swim: 1024, sprint: 2048, climb: 4096, flash: 8192, safe: 16384, wanted: 32768, use: 65536, fire: 131072, stege: 262144, lina: 524288 };
var DF = { lamp: 1, varm: 2, mark: 4, faller: 8, hem: 16 };
var CF = { siren: 1, lights: 2, horn: 4, engine: 8, flat: 16, brake: 32, burn: 64, dead: 128, lock: 256, air: 512 };

// src/shared/text.ts
var nice = (s) => s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s|&\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(It)\b/g, "IT") : s;
var minut = (t) => {
  const s = Math.max(0, Math.ceil(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// src/shared/data/items.ts
var I = (k, n3, cat, stack, d, o2 = {}) => ({ k, n: n3, cat, stack, d, ...o2 });
var list = [
  // Råvaror
  I("wood", "Tr\xE4", "res", 1e3, "Hugg tr\xE4d med yxa. Grunden till allt byggande."),
  I("stone", "Sten", "res", 1e3, "Bryt sten med hacka. Tegel och betong kr\xE4ver mycket sten."),
  I("metal", "Metall", "res", 1e3, "Skrot och malm. Vapen, d\xF6rrar och st\xE5lv\xE4ggar."),
  I("cloth", "Tyg", "res", 500, "Klipp s\xF6nder kl\xE4der och s\xE4ckar. Bandage, v\xE4skor och v\xE4star."),
  I("tech", "Elektronik", "res", 200, "Kretskort och kablage. Allt som drar str\xF6m beh\xF6ver det."),
  I("powder", "Krut", "res", 500, "Hemblandat krut till ammunition och spr\xE4ngdeg."),
  I("fuel", "Bensin", "res", 200, "Driver elverk. K\xF6ps p\xE5 macken eller tappas ur bilar."),
  // Verktyg
  I("rock", "Sten i handen", "tool", 1, "B\xE4ttre \xE4n ingenting. Hugger allt, l\xE5ngsamt."),
  I("axe", "Yxa", "tool", 1, "F\xE4ller tr\xE4d fort. Duger i n\xF6dfall som vapen."),
  I("pick", "Hacka", "tool", 1, "Bryter sten och malm."),
  I("hammer", "Hammare", "tool", 1, "Uppgradera, laga och riva dina egna byggdelar."),
  I("plan", "Byggritning", "tool", 1, "Placera ut grund, v\xE4ggar, bj\xE4lklag, trappor och tak."),
  I("wire", "Kabelvinda", "tool", 1, "Koppla ihop el. Klicka p\xE5 tv\xE5 apparater."),
  I("rortang", "R\xF6rt\xE5ng", "tool", 1, "Drar r\xF6r mellan maskiner och l\xE5dor. Klicka d\xE4r varorna kommer ut, sedan d\xE4r de ska in."),
  I("can", "Vattenkanna", "tool", 1, "Fyll vid tank eller brandpost och vattna plantorna."),
  I("pickset", "Dyrkset", "tool", 5, "Dyrkar upp l\xE5sta d\xF6rrar, bilar och kassask\xE5p.", { hot: 200 }),
  I("drill", "Borrmaskin", "tool", 1, "Borrar kassask\xE5p p\xE5 halva tiden. L\xE5ter mycket.", { hot: 800 }),
  I("ram", "Murbr\xE4cka", "tool", 1, "Sl\xE5r in d\xF6rrar. Kr\xE4ver husrannsakan f\xF6r spelarhus."),
  I("scanner", "V\xE4rmekamera", "tool", 1, "Ser v\xE4rme genom v\xE4ggar p\xE5 n\xE4ra h\xE5ll. Samlar bevis."),
  I("cuffs", "Handf\xE4ngsel", "tool", 1, "Grip en nedskjuten eller \xF6verrumplad misst\xE4nkt."),
  I("radio", "St\xF6rs\xE4ndare", "tool", 1, "Klicka f\xF6r att sl\xE5 p\xE5. Tystar larm och st\xF6r ut dr\xF6nare i n\xE4rheten i 45 sekunder.", { hot: 900 }),
  I("drone", "Dr\xF6nare", "tool", 1, "Spanar uppifr\xE5n med kamera, lampa och v\xE4rmebild. Laddas medan du b\xE4r den."),
  // Vapen
  I("knife", "F\xE4llkniv", "melee", 1, "Tyst. Dubbel skada bakifr\xE5n.", { hot: 100 }),
  I("bat", "Slagtr\xE4", "melee", 1, "Tung tr\xE4ff som s\xE4nker farten p\xE5 offret."),
  I("baton", "Teleskopbatong", "melee", 1, "Polisens n\xE4rstridsvapen. Tre tr\xE4ffar f\xE4ller."),
  I("pistol", "Norr 9", "gun", 1, "9 mm-pistol. P\xE5litlig och billig.", { hot: 600 }),
  I("revolver", "Sotaren .357", "gun", 1, "Sex skott som k\xE4nns i armen.", { hot: 900 }),
  I("smg", "K-pist m/52", "gun", 1, "Snabb kulspruta f\xF6r tr\xE5nga rum.", { hot: 1800 }),
  I("shotgun", "Avs\xE5gad", "gun", 1, "Tv\xE5 pipor. F\xF6r\xF6dande p\xE5 n\xE4ra h\xE5ll.", { hot: 1500 }),
  I("pump", "Pumphagel", "gun", 1, "Polisens d\xF6rr\xF6ppnare. \xC5tta patroner.", { hot: 2e3 }),
  I("rifle", "Karbin AK 7", "gun", 1, "Automatkarbin f\xF6r alla avst\xE5nd.", { hot: 3200 }),
  I("hunter", "\xC4lgstudsare", "gun", 1, "Jaktgev\xE4r med kikarsikte. Ett skott, en \xE4lg.", { hot: 2400 }),
  I("taser", "Elpistol", "gun", 1, "Lamsl\xE5r i tre sekunder p\xE5 n\xE4ra h\xE5ll. Perfekt inf\xF6r ett gripande."),
  // Ammo
  I("a9", "9 mm", "ammo", 120, "Till Norr 9 och K-pist."),
  I("a357", ".357", "ammo", 48, "Till Sotaren."),
  I("a12", "Hagelpatroner", "ammo", 40, "Till hagelgev\xE4r."),
  I("a556", "5,56 mm", "ammo", 120, "Till AK 7."),
  I("a308", ".308", "ammo", 40, "Till \xC4lgstudsaren."),
  I("atz", "Elpatroner", "ammo", 10, "Till elpistolen."),
  // Vård och kast
  I("bandage", "Bandage", "med", 5, "Stoppar bl\xF6dning och l\xE4ker 25 h\xE4lsa."),
  I("medkit", "Sjukv\xE5rdsv\xE4ska", "med", 2, "L\xE4ker 80 h\xE4lsa. Tar fyra sekunder."),
  I("energy", "Energidryck", "med", 5, "Full uth\xE5llighet och 10 h\xE4lsa."),
  I("flash", "Flashbang", "throw", 3, "Bl\xE4ndar alla som tittar."),
  I("smoke", "R\xF6kgranat", "throw", 3, "T\xE4t r\xF6k i 15 sekunder."),
  I("molotov", "Molotov", "throw", 3, "Brinner i tio sekunder. Biter p\xE5 tr\xE4.", { hot: 150 }),
  I("charge", "Spr\xE4ngdeg", "throw", 3, "Spr\xE4nger v\xE4ggar, d\xF6rrar och valv.", { hot: 1500 }),
  // Utrustning
  I("vest1", "Hemgjord v\xE4st", "gear", 1, "50 i skydd."),
  I("vest2", "Skyddsv\xE4st", "gear", 1, "100 i skydd."),
  I("mask", "R\xE5narluva", "gear", 1, "Vittnen kan inte peka ut dig.", { hot: 20 }),
  I("bag", "Sportbag", "gear", 1, "Tolv extra platser."),
  // Odling
  I("seed", "Fr\xF6n", "farm", 50, "Sex gener per fr\xF6. Korsa plantor bredvid varandra f\xF6r b\xE4ttre sk\xF6rd.", { hot: 20 }),
  I("soil", "V\xE4xtn\xE4ring", "farm", 50, "Snabbare tillv\xE4xt och st\xF6rre sk\xF6rd."),
  I("potato", "Potatis", "farm", 100, "Kan bli mos. Eller n\xE5got starkare."),
  I("sugar", "Socker", "farm", 100, "Till m\xE4sken."),
  // Teknik
  I("gpu", "Grafikkort", "tech", 4, "Hj\xE4rtat i en mining-rigg. 400 kr i minuten.", { v: 2600 }),
  I("usb", "H\xE5rdvarupl\xE5nbok", "tech", 10, "Krypto i fickan. Byarna tar emot utan fr\xE5gor."),
  I("lamp", "Reservlampa", "tech", 10, "Till gatubelysningen. Eller v\xE4xtbelysningen."),
  // Varor
  I("bud", "F\xE4rska knoppar", "goods", 100, "M\xE5ste torkas innan n\xE5gon vill ha dem.", { hot: 40, v: 25 }),
  I("weed", "Torkad weed", "goods", 100, "Klar att packas.", { hot: 90, v: 70 }),
  I("pack", "Weedp\xE5se", "goods", 50, "F\xF6rsegling. Mindre lukt och b\xE4ttre pris.", { hot: 140, v: 115 }),
  I("moon", "Hembr\xE4nt", "goods", 24, "Klart som vatten. Luktar inte som vatten.", { hot: 380, v: 450 }),
  I("jewel", "Smycken", "goods", 20, "St\xF6ldgods fr\xE5n Guldsmeden.", { hot: 1500, v: 1500 }),
  I("gold", "Guldtacka", "goods", 4, "Tung. Du springer inte med den h\xE4r.", { hot: 9e3, v: 9e3 }),
  I("stolen", "St\xF6ldgods", "goods", 10, "Elektronik och cigaretter ur hamnlagret.", { hot: 1100, v: 1200 }),
  I("evid", "Beslag", "goods", 40, "Plomberad bevisp\xE5se. K\xF6r den till polishuset.", { v: 0 }),
  I("dirty", "Svarta pengar", "cash", 2e5, "V\xE4rdel\xF6sa tills de l\xE4mnat stan. Tappas n\xE4r du d\xF6r.", { hot: 1 })
];
var ITEMS = Object.fromEntries(list.map((i) => [i.k, i]));
var itemName = (k) => ITEMS[k]?.n ?? DEPLOY_NAME[k] ?? k;
var DEPLOY_NAME = {};
var GUNS = {
  pistol: { dmg: 24, head: 2.2, rpm: 380, mag: 15, reload: 1.7, auto: false, pellets: 1, hip: 0.024, ads: 55e-4, kick: 0.01, rv: 0.02, rh: 7e-3, r0: 22, r1: 60, min: 0.5, ammo: "a9", fov: 50, adsT: 0.16, loud: 95, snd: "pistol", two: false, draw: 0.35, bdmg: 3 },
  revolver: { dmg: 48, head: 2.2, rpm: 145, mag: 6, reload: 2.6, auto: false, pellets: 1, hip: 0.03, ads: 5e-3, kick: 0.024, rv: 0.052, rh: 0.012, r0: 28, r1: 75, min: 0.55, ammo: "a357", fov: 48, adsT: 0.2, loud: 120, snd: "revolver", two: false, draw: 0.45, bdmg: 6 },
  smg: { dmg: 17, head: 1.9, rpm: 760, mag: 30, reload: 2.2, auto: true, pellets: 1, hip: 0.03, ads: 0.011, kick: 45e-4, rv: 0.011, rh: 8e-3, r0: 18, r1: 50, min: 0.45, ammo: "a9", fov: 50, adsT: 0.2, loud: 100, snd: "smg", two: true, draw: 0.5, bdmg: 2.5 },
  shotgun: { dmg: 13, head: 1.5, rpm: 170, mag: 2, reload: 2.4, auto: false, pellets: 10, hip: 0.068, ads: 0.052, kick: 0.02, rv: 0.07, rh: 0.02, r0: 9, r1: 28, min: 0.18, ammo: "a12", fov: 54, adsT: 0.22, loud: 130, snd: "shotgun", two: true, draw: 0.5, bdmg: 4 },
  pump: { dmg: 12, head: 1.5, rpm: 72, mag: 8, reload: 0.55, auto: false, pellets: 9, hip: 0.05, ads: 0.034, kick: 0.02, rv: 0.06, rh: 0.015, r0: 13, r1: 38, min: 0.2, ammo: "a12", fov: 52, adsT: 0.24, loud: 130, snd: "pump", two: true, shell: true, draw: 0.6, bdmg: 5 },
  rifle: { dmg: 27, head: 2.1, rpm: 600, mag: 30, reload: 2.4, auto: true, pellets: 1, hip: 0.036, ads: 42e-4, kick: 5e-3, rv: 0.015, rh: 8e-3, r0: 55, r1: 140, min: 0.6, ammo: "a556", fov: 42, adsT: 0.26, loud: 145, snd: "rifle", two: true, draw: 0.65, bdmg: 5 },
  hunter: { dmg: 86, head: 2.4, rpm: 46, mag: 5, reload: 3, auto: false, pellets: 1, hip: 0.07, ads: 4e-4, kick: 0.05, rv: 0.085, rh: 0.012, r0: 140, r1: 260, min: 0.8, ammo: "a308", fov: 16, adsT: 0.36, loud: 170, snd: "hunter", two: true, draw: 0.8, bdmg: 16 },
  taser: { dmg: 4, head: 1, rpm: 60, mag: 1, reload: 1.9, auto: false, pellets: 1, hip: 0.02, ads: 4e-3, kick: 0.01, rv: 0.01, rh: 0, r0: 7.5, r1: 8.5, min: 0, ammo: "atz", fov: 54, adsT: 0.14, loud: 18, snd: "taser", two: false, stun: 3, draw: 0.35, bdmg: 0 }
};
var MELEE = {
  "": { dmg: 12, rate: 0.45, reach: 1.7, wood: 0, stone: 0, metal: 0, snd: "punch" },
  rock: { dmg: 18, rate: 0.7, reach: 1.8, wood: 9, stone: 8, metal: 6, snd: "thud" },
  axe: { dmg: 34, rate: 0.75, reach: 2, wood: 30, stone: 5, metal: 5, snd: "axe" },
  pick: { dmg: 30, rate: 0.8, reach: 2, wood: 8, stone: 28, metal: 22, snd: "pick" },
  knife: { dmg: 38, rate: 0.5, reach: 1.7, wood: 4, stone: 1, metal: 1, snd: "knife" },
  bat: { dmg: 36, rate: 0.8, reach: 2, wood: 2, stone: 1, metal: 1, stun: 0.5, snd: "bat" },
  baton: { dmg: 34, rate: 0.6, reach: 1.9, wood: 1, stone: 1, metal: 1, stun: 0.7, snd: "bat" },
  hammer: { dmg: 22, rate: 0.6, reach: 1.9, wood: 3, stone: 3, metal: 3, snd: "thud" },
  ram: { dmg: 40, rate: 1.4, reach: 2.2, wood: 0, stone: 0, metal: 0, snd: "ram" }
};
var Rc = (out, n3, t, wb, tab, inn) => ({ out, n: n3, t, wb, tab, in: inn });
var RECIPES = [
  Rc("axe", 1, 5, 0, "grund", { wood: 60, metal: 40 }),
  Rc("pick", 1, 5, 0, "grund", { wood: 60, metal: 50 }),
  Rc("plan", 1, 2, 0, "grund", { wood: 20 }),
  Rc("hammer", 1, 3, 0, "grund", { wood: 60 }),
  Rc("bandage", 2, 3, 0, "grund", { cloth: 12 }),
  Rc("knife", 1, 5, 0, "grund", { metal: 50, wood: 20 }),
  Rc("bat", 1, 4, 0, "grund", { wood: 120 }),
  Rc("bag", 1, 8, 0, "grund", { cloth: 60 }),
  Rc("mask", 1, 4, 0, "grund", { cloth: 15 }),
  Rc("wire", 1, 4, 0, "grund", { metal: 30, tech: 2 }),
  Rc("can", 1, 3, 0, "grund", { metal: 40 }),
  Rc("medkit", 1, 10, 1, "grund", { cloth: 40, tech: 3 }),
  Rc("vest1", 1, 12, 1, "grund", { cloth: 60, metal: 80 }),
  Rc("vest2", 1, 20, 2, "grund", { cloth: 80, metal: 220, tech: 6 }),
  Rc("powder", 40, 6, 1, "vapen", { stone: 40, metal: 20 }),
  Rc("rortang", 1, 5, 1, "teknik", { metal: 60, tech: 2 }),
  Rc("a9", 24, 5, 1, "vapen", { metal: 24, powder: 20 }),
  Rc("a12", 8, 5, 1, "vapen", { metal: 20, powder: 24, cloth: 4 }),
  Rc("a357", 12, 6, 1, "vapen", { metal: 24, powder: 24 }),
  Rc("a556", 30, 8, 2, "vapen", { metal: 45, powder: 45 }),
  Rc("a308", 8, 8, 2, "vapen", { metal: 30, powder: 36 }),
  Rc("pistol", 1, 18, 1, "vapen", { metal: 180, wood: 40, tech: 3 }),
  Rc("shotgun", 1, 16, 1, "vapen", { metal: 160, wood: 120 }),
  Rc("revolver", 1, 20, 2, "vapen", { metal: 260, wood: 60, tech: 4 }),
  Rc("smg", 1, 28, 2, "vapen", { metal: 380, tech: 12, cloth: 20 }),
  Rc("rifle", 1, 40, 3, "vapen", { metal: 650, wood: 150, tech: 20 }),
  Rc("molotov", 1, 5, 1, "vapen", { fuel: 12, cloth: 8 }),
  Rc("smoke", 1, 6, 1, "vapen", { powder: 20, metal: 20, cloth: 6 }),
  Rc("pickset", 1, 5, 1, "r\xE5n", { metal: 40, tech: 2 }),
  Rc("drill", 1, 18, 2, "r\xE5n", { metal: 260, tech: 14 }),
  Rc("radio", 1, 20, 2, "r\xE5n", { metal: 120, tech: 24 }),
  Rc("charge", 1, 22, 3, "r\xE5n", { powder: 180, tech: 10, metal: 60, fuel: 20 })
];
var KLADPRIS = 400;
var SNACK = { frukt: { n: "ett \xE4pple", p: 20, hp: 6, t: 40 }, ost: { n: "en ostmacka", p: 45, hp: 12, t: 80 }, fisk: { n: "r\xF6kt makrill", p: 60, hp: 15, t: 90 }, honung: { n: "en honungskaka", p: 35, hp: 10, t: 60 }, icecart: { n: "en glass", p: 30, hp: 8, t: 50 } };
var SHOPS = {
  bjorkby: { sells: [["seed", 4, 200], ["soil", 10, 250], ["potato", 40, 300], ["sugar", 20, 240], ["can", 1, 200], ["cloth", 50, 250], ["axe", 1, 350]] },
  tallmo: { sells: [["seed", 4, 220], ["soil", 10, 250], ["hunter", 1, 5200], ["a308", 10, 500], ["a12", 10, 380], ["pick", 1, 400], ["wood", 300, 450], ["powder", 60, 420]] },
  ostervik: { sells: [["gpu", 1, 2600], ["tech", 10, 550], ["usb", 1, 150], ["wire", 1, 220], ["radio", 1, 2400], ["fuel", 25, 300], ["drone", 1, 3500], ["rortang", 1, 350]] },
  strandnas: { sells: [["seed", 4, 180], ["fuel", 25, 260], ["metal", 200, 600], ["pistol", 1, 2200], ["a9", 30, 420], ["charge", 1, 3800], ["cloth", 50, 240], ["sugar", 20, 260]] },
  skrot: { sells: [["metal", 200, 520], ["tech", 8, 520], ["pickset", 1, 350], ["drill", 1, 2900], ["shotgun", 1, 1900], ["smg", 1, 5600], ["a9", 30, 380], ["a12", 10, 340], ["vest1", 1, 900], ["mask", 1, 150], ["fuel", 25, 320]] }
};
var DEMAND = {
  bjorkby: { moon: 1.15, pack: 0.95, weed: 0.8, jewel: 0.6, gpu: 0.4 },
  tallmo: { pack: 1.25, weed: 1.05, moon: 0.9, stolen: 0.7, gold: 0.75 },
  ostervik: { usb: 1.12, jewel: 0.95, stolen: 1, pack: 1, gpu: 0.7, gold: 0.85 },
  strandnas: { pack: 1, weed: 0.85, moon: 1, usb: 0.95, jewel: 0.85, stolen: 0.95, gold: 1, gpu: 0.6 }
};
var ARMORY = [["a9", 30, 100], ["a12", 10, 150], ["a556", 30, 250], ["atz", 4, 80], ["bandage", 2, 60], ["medkit", 1, 250], ["vest2", 1, 500], ["pump", 1, 1200], ["smg", 1, 1500], ["rifle", 1, 3e3], ["hunter", 1, 3200], ["a308", 10, 300], ["flash", 1, 200], ["smoke", 1, 150], ["scanner", 1, 800], ["ram", 1, 400], ["charge", 1, 2500], ["taser", 1, 300], ["bag", 1, 100], ["energy", 2, 60], ["drone", 1, 900]];
var COP_CRAFT = /* @__PURE__ */ new Set(["barricade", "sandbag", "spikes", "bandage", "axe", "pick"]);

// src/shared/data/build.ts
var S = 3;
var WALL_H = 3;
var FLOOR_T = 0.2;
var WALL_T = 0.2;
var APO = S / 2;
var APO3 = 0.8660254;
var PIECES = {
  fsq: { k: "fsq", n: "Grund", mul: 1.5, hp: 1.4, sock: "found", d: "Fyrkantig grund. B\xF6rja h\xE4r." },
  ftri: { k: "ftri", n: "Grund, trekant", mul: 0.8, hp: 1.3, sock: "found", d: "Trekantig grund f\xF6r h\xF6rn och runda hus." },
  wall: { k: "wall", n: "V\xE4gg", mul: 1, hp: 1, sock: "edge", d: "B\xE4r bj\xE4lklag och tak." },
  door: { k: "door", n: "D\xF6rrkarm", mul: 0.9, hp: 1, sock: "edge", d: "S\xE4tt en d\xF6rr i \xF6ppningen." },
  win: { k: "win", n: "F\xF6nsterv\xE4gg", mul: 0.9, hp: 0.95, sock: "edge", d: "Skjut ut. Eller f\xE5 in ljus." },
  half: { k: "half", n: "Halvv\xE4gg", mul: 0.5, hp: 0.8, sock: "edge", d: "Skydd p\xE5 taket." },
  racke: { k: "racke", n: "R\xE4cke", mul: 0.25, hp: 0.4, sock: "edge", d: "Runt terrassen. G\xE5r att skjuta igenom och hoppa \xF6ver." },
  garage: { k: "garage", n: "Garage\xF6ppning", mul: 1, hp: 1, sock: "edge", d: "Rymmer en bil med pl\xE5tport." },
  floor: { k: "floor", n: "Bj\xE4lklag", mul: 0.7, hp: 0.8, sock: "cell", d: "Golv och tak mellan v\xE5ningar." },
  floortri: { k: "floortri", n: "Bj\xE4lklag, trekant", mul: 0.45, hp: 0.8, sock: "cell", d: "Till trekantiga rum." },
  lucka: { k: "lucka", n: "Bj\xE4lklag med stege", mul: 0.7, hp: 0.8, sock: "cell", d: "Kl\xE4ttra med W. S\xE4tt en lucka i h\xE5let s\xE5 \xE4r det l\xE5st." },
  stairs: { k: "stairs", n: "Trappa", mul: 0.8, hp: 0.8, sock: "inner", d: "Upp till n\xE4sta v\xE5ning." },
  roof: { k: "roof", n: "Sluttande tak", mul: 0.8, hp: 0.8, sock: "cell", d: "Stiger in\xE5t fr\xE5n v\xE4ggen." },
  rooftri: { k: "rooftri", n: "Sluttande tak, trekant", mul: 0.5, hp: 0.8, sock: "cell", d: "Till h\xF6rn och torn. Sex stycken blir en spetsig huv." },
  ramp: { k: "ramp", n: "Ramp", mul: 0.6, hp: 0.8, sock: "step", d: "Fr\xE5n marken upp p\xE5 grunden." }
};
var GRADES = [
  { n: "Stomme", hp: 40, cost: { wood: 15 }, mat: "wood" },
  { n: "Tr\xE4", hp: 250, cost: { wood: 60 }, mat: "wood" },
  { n: "Tegel", hp: 500, cost: { stone: 120 }, mat: "stone" },
  { n: "Betong", hp: 1e3, cost: { stone: 200, metal: 40 }, mat: "stone" },
  { n: "St\xE5l", hp: 2e3, cost: { metal: 160, tech: 2 }, mat: "metal" }
];
var pieceCost = (k, g) => Object.fromEntries(Object.entries(GRADES[g].cost).map(([a, b]) => [a, Math.max(1, Math.round(b * PIECES[k].mul))]));
var pieceHp = (k, g) => Math.round(GRADES[g].hp * PIECES[k].hp);
var D = (k, n3, w2, h, dp, hp, at, tab, wb, cost, d, o2 = {}) => ({ k, n: n3, w: w2, h, dp, hp, at, tab, wb, cost, d, solid: true, mat: "wood", ...o2 });
var defs = [
  // Bygg
  D("cupboard", "Byggsk\xE5p", 1, 1.9, 0.5, 400, "floor", "bygg", 0, { wood: 300, metal: 30 }, "Ditt lag \xE4ger marken 20 meter runt sk\xE5pet. L\xE4gg material h\xE4r s\xE5 lagas huset.", { store: 12, use: "store" }),
  D("door1", "Tr\xE4d\xF6rr", 1.1, 2.2, 0.08, 220, "door", "bygg", 0, { wood: 180 }, "L\xE5st f\xF6r alla utom ditt lag.", { use: "door" }),
  D("door2", "Pl\xE5td\xF6rr", 1.1, 2.2, 0.08, 700, "door", "bygg", 1, { metal: 150 }, "H\xE5ller mot yxor. Inte mot murbr\xE4ckor.", { use: "door", mat: "metal" }),
  D("door3", "S\xE4kerhetsd\xF6rr", 1.1, 2.2, 0.1, 1700, "door", "bygg", 2, { metal: 420, tech: 6 }, "St\xE5l med sju l\xE5skolvar.", { use: "door", mat: "metal" }),
  D("gdoor", "Garageport", 2.5, 2.5, 0.1, 900, "garage", "bygg", 2, { metal: 300, tech: 4 }, "Rullar upp. Rymmer en sk\xE5pbil.", { use: "door", mat: "metal" }),
  D("bars", "F\xF6nstergaller", 1.3, 1.1, 0.06, 500, "win", "bygg", 1, { metal: 80 }, "Du kan skjuta ut. Ingen kan kl\xE4ttra in.", { mat: "metal" }),
  D("pane", "F\xF6nsterruta", 1.3, 1.1, 0.06, 22, "win", "bygg", 0, { wood: 40, metal: 20 }, "St\xE4nger ute regn och ov\xE4lkomna, tills n\xE5gon krossar den.", { mat: "glass" }),
  D("shut", "F\xF6nsterluckor", 1.3, 1.1, 0.06, 200, "win", "bygg", 0, { wood: 80 }, "D\xF6ljer ljuset fr\xE5n v\xE4xtlamporna.", {}),
  D("saljlucka", "S\xE4ljlucka", 1.3, 1.1, 0.1, 450, "win", "bygg", 1, { wood: 60, metal: 140 }, "Fyll den med weed, p\xE5sar eller hembr\xE4nt s\xE5 kommer kunderna hem till er. Ju fler n\xF6jda kunder, desto fler hittar hit, och polisen kan f\xF6lja efter dem.", { use: "store", store: 6, mat: "metal", light: { c: 16768178, i: 1.15, r: 7, y: 0.96 } }),
  D("lucka1", "Tr\xE4lucka", 1.1, 0.1, 1.1, 200, "lucka", "bygg", 0, { wood: 120 }, "St\xE4nger h\xE5let i ett bj\xE4lklag med stege. L\xE5st f\xF6r alla utom ditt lag.", { use: "door" }),
  D("lucka2", "St\xE5llucka", 1.1, 0.1, 1.1, 900, "lucka", "bygg", 1, { metal: 170, tech: 1 }, "Ratt och l\xE5skolvar. \xD6verv\xE5ningen blir ett kassask\xE5p.", { use: "door", mat: "metal" }),
  D("tunnel", "Tunnellucka", 0.95, 0.12, 0.95, 400, "any", "bygg", 1, { wood: 120, metal: 20 }, "S\xE4tt en inne och en ute, h\xF6gst 45 meter is\xE4r. Kl\xE4ttra ner och gr\xE4v dig fram med hackan. Polisen ser inte luckan om de inte letar.", { use: "tunnel", solid: false, stack: 4 }),
  D("panorama", "Panoramaf\xF6nster", 2.5, 2.5, 0.08, 40, "garage", "bygg", 1, { wood: 60, metal: 60 }, "Glas fr\xE5n golv till tak. Snyggt inifr\xE5n, och utifr\xE5n.", { mat: "glass" }),
  D("barricade", "Barrikad", 2, 1.2, 0.5, 200, "any", "bygg", 0, { wood: 100 }, "Snabbt skydd. G\xE5r att st\xE4lla var som helst.", { cop: true }),
  D("sandbag", "Sands\xE4ckar", 1.8, 0.9, 0.6, 500, "any", "bygg", 1, { cloth: 40, stone: 60 }, "T\xE5l mycket kulor.", { mat: "cloth", cop: true }),
  D("spikes", "Spikmatta", 3.4, 0.08, 0.5, 150, "any", "bygg", 1, { metal: 90 }, "Punkterar alla bilar som k\xF6r \xF6ver.", { solid: false, mat: "metal", cop: true, stack: 3 }),
  D("plank", "H\xF6gt plank", 4, 3, 0.22, 420, "ground", "bygg", 0, { wood: 200 }, "Tre meter h\xF6gt. Hakar i n\xE4sta del, s\xE5 ni f\xE5r en hel inh\xE4gnad.", { link: true, stack: 10 }),
  D("mur", "Betongmur", 4, 3, 0.3, 1300, "ground", "bygg", 2, { stone: 240, metal: 50 }, "Betong med taggtr\xE5d p\xE5 toppen. Stoppar kulor, bilar och blickar.", { link: true, mat: "stone", stack: 10 }),
  D("grind1", "Plankgrind", 4, 3, 0.22, 380, "ground", "bygg", 0, { wood: 260, metal: 40 }, "Bred nog f\xF6r bilen. Tuta s\xE5 \xF6ppnas den.", { link: true, use: "door", stack: 3 }),
  D("grind2", "St\xE5lgrind", 4, 3, 0.26, 1200, "ground", "bygg", 2, { metal: 340, tech: 4 }, "Tung och seg att bryta upp. Tuta s\xE5 \xF6ppnas den.", { link: true, use: "door", mat: "metal", stack: 3 }),
  D("lonn", "L\xF6nnd\xF6rr", 1.1, 2.2, 0.32, 520, "door", "bygg", 1, { wood: 240, metal: 40, cloth: 20 }, "Ser ut som en bokhylla. G\xF6m odlingen bakom den.", { use: "door" }),
  D("flood", "Str\xE5lkastare", 0.7, 2.7, 0.7, 140, "any", "teknik", 1, { metal: 90, tech: 5 }, "Lyser upp g\xE5rden. T\xE4nds av sig sj\xE4lv n\xE4r det blir m\xF6rkt.", { pw: -3, light: { c: 16773330, i: 2.6, r: 19, y: 2.5 }, mat: "metal", el: true }),
  // Lager
  D("garderob", "Garderob", 1.15, 2.05, 0.56, 160, "floor", "inredning", 0, { wood: 160, cloth: 40 }, "Byt kl\xE4der h\xE4r. Ser ingen polis dig s\xE5 tappar de bort dig.", { use: "klad" }),
  D("shelf", "Bokhylla", 1.1, 2.1, 0.34, 160, "floor", "inredning", 0, { wood: 140, cloth: 10 }, "Tolv platser bakom b\xF6ckerna.", { store: 12, use: "store" }),
  D("box1", "Tr\xE4l\xE5da", 0.9, 0.6, 0.55, 150, "floor", "bygg", 0, { wood: 100 }, "18 platser.", { store: 18, use: "store" }),
  D("box2", "Stor l\xE5da", 1.7, 0.9, 0.8, 320, "floor", "bygg", 1, { wood: 260, metal: 40 }, "36 platser.", { store: 36, use: "store" }),
  D("safebox", "Eget kassask\xE5p", 0.75, 0.95, 0.65, 2200, "floor", "bygg", 2, { metal: 380, tech: 8 }, "Tolv platser bakom fem centimeter st\xE5l.", { store: 12, use: "store", mat: "metal" }),
  D("stash", "G\xF6mma", 0.5, 0.1, 0.5, 60, "ground", "grund", 0, { cloth: 15 }, "Gr\xE4vs ner i marken. Sv\xE5r att hitta. Sex platser.", { store: 6, use: "store", solid: false, mat: "cloth", stack: 5 }),
  D("bedroll", "Sovs\xE4ck", 0.8, 0.15, 1.9, 60, "floor", "grund", 0, { cloth: 40 }, "Vakna h\xE4r n\xE4r du d\xF6tt.", { use: "bed", solid: false, mat: "cloth" }),
  D("bed2", "S\xE4ng", 1.2, 0.55, 2, 200, "floor", "inredning", 1, { wood: 150, cloth: 80 }, "Vakna h\xE4r med full h\xE4lsa.", { use: "bed" }),
  D("wb1", "Arbetsb\xE4nk 1", 1.8, 1, 0.8, 300, "floor", "bygg", 0, { wood: 200, metal: 60 }, "L\xE5ser upp enkla vapen och verktyg.", { use: "bench" }),
  D("wb2", "Arbetsb\xE4nk 2", 1.9, 1.2, 0.9, 500, "floor", "bygg", 1, { metal: 280, tech: 12 }, "L\xE5ser upp K-pist, borr och skyddsv\xE4st.", { use: "bench", mat: "metal" }),
  D("wb3", "Arbetsb\xE4nk 3", 2, 1.5, 0.95, 700, "floor", "bygg", 2, { metal: 600, tech: 30 }, "L\xE5ser upp AK 7 och spr\xE4ngdeg.", { use: "bench", mat: "metal" }),
  // Odling
  D("planter", "Odlingsl\xE5da", 1.7, 0.45, 1.7, 180, "floor", "odling", 0, { wood: 120, cloth: 10 }, "Fyra plantor. Beh\xF6ver vatten, ljus och k\xE4rlek.", { use: "plant", hot: 600 }),
  D("growlamp", "V\xE4xtlampa", 1.2, 0.18, 0.4, 80, "ceil", "odling", 1, { metal: 60, tech: 4 }, "Ljus dygnet runt f\xF6r l\xE5dor inom fyra meter.", { pw: -4, light: { c: 15770367, i: 1.35, r: 7, y: -0.4 }, solid: false, mat: "metal", el: true, hot: 400 }),
  D("sprinkler", "Sprinkler", 0.3, 0.25, 0.3, 60, "ceil", "odling", 1, { metal: 50, tech: 2 }, "Vattnar alla l\xE5dor inom fyra meter fr\xE5n n\xE4rmaste tank.", { pw: -1, solid: false, mat: "metal", el: true }),
  D("tank", "Vattentank", 1.1, 1.5, 1.1, 260, "floor", "odling", 1, { metal: 120, cloth: 20 }, "400 liter. Fylls av regn ute och av sig sj\xE4lv l\xE5ngsamt inne.", { use: "tank", mat: "metal" }),
  D("filter", "Kolfilter", 0.6, 0.6, 1.1, 140, "ceil", "odling", 1, { metal: 90, cloth: 20, tech: 3 }, "Tar bort lukten inom \xE5tta meter.", { pw: -2, solid: false, mat: "metal", el: true }),
  D("dryer", "Torkst\xE4llning", 1.6, 1.8, 0.5, 120, "floor", "odling", 0, { wood: 90, cloth: 10 }, "Torkar knoppar. Fem platser.", { use: "store", store: 5 }),
  D("packer", "Packbord", 1.4, 1.2, 0.7, 160, "floor", "odling", 1, { wood: 80, metal: 60, tech: 3 }, "Packar torkad weed i luktfria p\xE5sar.", { pw: -2, use: "store", store: 6, el: true }),
  D("still", "Hembr\xE4nningsapparat", 1.3, 1.6, 0.8, 200, "floor", "odling", 1, { metal: 160, tech: 3 }, "Potatis och socker blir flaskor. \xC5tta liter vatten per sats.", { pw: -3, use: "store", store: 8, mat: "metal", el: true, hot: 900 }),
  // Teknik
  D("rig", "Mining-rigg", 1, 0.9, 0.5, 160, "floor", "teknik", 1, { metal: 90, tech: 8 }, "Plats f\xF6r fyra grafikkort. Beh\xF6ver str\xF6m, n\xE4t och kyla.", { pw: -1, use: "store", store: 4, mat: "metal", el: true, hot: 1200 }),
  D("router", "Router", 0.35, 0.2, 0.25, 50, "any", "teknik", 1, { tech: 5 }, "N\xE4t till riggar, kameror och datorn.", { pw: -1, solid: false, mat: "metal", el: true }),
  D("pc", "Dator", 1.2, 1.25, 0.65, 120, "floor", "teknik", 1, { wood: 60, tech: 12 }, "S\xE4lj krypto, f\xF6lj kursen och se kamerorna.", { pw: -1, use: "pc", el: true }),
  D("fan", "Golvfl\xE4kt", 0.5, 1.2, 0.45, 60, "floor", "teknik", 1, { metal: 50, tech: 2 }, "Kyler lite.", { pw: -1, mat: "metal", el: true }),
  D("ac", "Kylaggregat", 0.95, 0.4, 0.3, 120, "wall", "teknik", 2, { metal: 140, tech: 8 }, "Kyler mycket. Drar mycket.", { pw: -4, solid: false, mat: "metal", el: true }),
  D("gen", "Elverk", 1, 0.8, 0.65, 260, "any", "teknik", 1, { metal: 200, tech: 6 }, "Ger 16 i effekt. Slukar bensin och h\xF6rs l\xE5ngt.", { pw: 16, use: "store", store: 2, mat: "metal", el: true }),
  D("solar", "Solpanel", 1.7, 0.7, 1.1, 120, "any", "teknik", 2, { metal: 110, tech: 12 }, "Ger upp till 6 p\xE5 dagen. Helt tyst.", { pw: 6, mat: "metal", el: true }),
  D("battery", "Batteri", 0.6, 0.55, 0.4, 150, "any", "teknik", 1, { metal: 120, tech: 8 }, "Sparar \xF6verskott till natten.", { pw: 0, mat: "metal", el: true }),
  D("tap", "Tjuvkoppling", 0.45, 0.6, 0.2, 100, "any", "teknik", 1, { metal: 60, tech: 6 }, "Gratis str\xF6m, 26 i effekt. H\xF6gst 16 meter fr\xE5n en elstolpe. Elbolaget m\xE4rker det till slut.", { pw: 26, mat: "metal", el: true, hot: 300 }),
  D("switch", "Str\xF6mbrytare", 0.2, 0.3, 0.1, 40, "any", "teknik", 0, { metal: 15, tech: 1 }, "Bryter allt som \xE4r kopplat via den.", { pw: 0, solid: false, use: "switch", mat: "metal", el: true }),
  D("sensor", "R\xF6relsevakt", 0.2, 0.26, 0.12, 40, "any", "teknik", 1, { metal: 20, tech: 3 }, "En str\xF6mbrytare som k\xE4nner av folk inom \xE5tta meter. T\xE4nd en lampa, starta musiken eller sl\xE4ck odlingen n\xE4r en fr\xE4mling kommer.", { pw: 0, solid: false, use: "sensor", mat: "metal", el: true }),
  D("panik", "Panikknapp", 0.26, 0.28, 0.14, 60, "any", "teknik", 1, { metal: 40, tech: 3 }, "Ett slag sl\xE4cker, tystar och st\xE4nger allt inom 25 meter. Ett till s\xE4tter p\xE5 det igen. Lukten blir kvar.", { solid: false, use: "panik", mat: "metal" }),
  D("lampc", "Taklampa", 0.4, 0.3, 0.4, 40, "ceil", "inredning", 0, { metal: 20, tech: 1 }, "Varmt ljus.", { pw: -1, light: { c: 16768182, i: 0.98, r: 8, y: -0.4 }, solid: false, mat: "metal", el: true, stack: 5 }),
  D("neon", "Neonskylt", 1.6, 0.6, 0.12, 40, "wall", "inredning", 1, { metal: 30, tech: 5 }, "Skriv vad du vill.", { pw: -1, light: { c: 16727976, i: 0.8, r: 5.5, y: 0 }, solid: false, use: "text", mat: "glass", el: true }),
  D("cam", "\xD6vervakningskamera", 0.25, 0.25, 0.4, 60, "wall", "teknik", 1, { metal: 40, tech: 6 }, "Varnar n\xE4r n\xE5gon ok\xE4nd syns. Kr\xE4ver router.", { pw: -1, solid: false, mat: "metal", el: true }),
  D("alarm", "R\xF6relselarm", 0.2, 0.2, 0.12, 40, "wall", "teknik", 1, { metal: 20, tech: 4 }, "Tjuter n\xE4r n\xE5gon g\xE5r f\xF6rbi inom sju meter.", { pw: -1, solid: false, mat: "metal", el: true }),
  D("trap", "Sj\xE4lvskott", 0.5, 0.9, 0.7, 200, "floor", "teknik", 2, { metal: 180, wood: 60, tech: 6 }, "Hagelgev\xE4r p\xE5 stativ. Skjuter p\xE5 alla utom ditt lag. Laddas med hagel.", { use: "store", store: 1, mat: "metal", hot: 500 }),
  // Rörpost
  D("rorpump", "R\xF6rpump", 0.7, 0.85, 0.55, 180, "floor", "teknik", 1, { metal: 120, tech: 8 }, "Bl\xE5ser varor genom alla r\xF6r inom 14 meter. Dra r\xF6ren med r\xF6rt\xE5ngen.", { pw: -2, mat: "metal", el: true, hot: 200 }),
  D("skord", "Sk\xF6rdearm", 0.5, 0.6, 0.5, 160, "ceil", "odling", 2, { metal: 240, tech: 18 }, "Sk\xF6rdar mogna plantor inom tv\xE5 och en halv meter och s\xE5r nya fr\xF6n ur sitt magasin. Dra ett r\xF6r till torkst\xE4llningen.", { pw: -3, use: "store", store: 4, solid: false, mat: "metal", el: true, hot: 600 }),
  D("lastare", "Lastr\xF6r", 0.5, 2.1, 0.5, 200, "any", "teknik", 1, { metal: 80, tech: 2 }, "Slutet p\xE5 l\xF6pande bandet. Varorna hamnar i bagaget p\xE5 bilen som st\xE5r bredvid.", { mat: "metal" }),
  D("dorrm", "D\xF6rr\xF6ppnare", 0.5, 0.16, 0.14, 80, "karm", "teknik", 1, { metal: 40, tech: 4 }, "Sitter ovanf\xF6r d\xF6rren eller garageporten och \xF6ppnar n\xE4r n\xE5gon i laget kommer. Beh\xF6ver str\xF6m.", { pw: -1, solid: false, use: "dorrm", mat: "metal", el: true }),
  // Inredning
  D("kamin", "J\xE4rnkamin", 0.9, 1.05, 0.6, 600, "floor", "inredning", 1, { metal: 160, stone: 40 }, "Eldar ved och l\xE4ker den som v\xE4rmer sig. Br\xE4nner upp gr\xE4s, pengar och annat som polisen inte ska hitta.", { store: 6, use: "store", mat: "metal", light: { c: 16745526, i: 1.2, r: 7.5, y: 0.5 } }),
  D("vapen", "Vapenv\xE4gg", 2.1, 1.3, 0.14, 180, "wall", "inredning", 0, { wood: 120, metal: 30 }, "Sex krokar f\xF6r vapen och verktyg. Titta p\xE5 en krok f\xF6r att h\xE4nga upp eller ta ner. H\xE4ng den inte mitt emot f\xF6nstret.", { store: 6, use: "vapen", solid: false }),
  D("sofa", "Soffa", 2, 0.9, 0.85, 120, "floor", "inredning", 0, { wood: 60, cloth: 60 }, "Sliten men sk\xF6n.", { mat: "cloth" }),
  D("tvset", "Platt-TV", 1.4, 1.2, 0.42, 60, "floor", "inredning", 1, { wood: 40, tech: 8 }, "Bara tre kanaler.", { pw: -1, light: { c: 6994175, i: 0.8, r: 5, y: 0.8 }, el: true }),
  D("rug", "Matta", 2, 0.02, 1.4, 30, "floor", "inredning", 0, { cloth: 50 }, "Binder ihop rummet.", { solid: false, mat: "cloth" }),
  D("stereo", "Bergspr\xE4ngare", 0.65, 0.35, 0.25, 50, "any", "inredning", 1, { metal: 30, tech: 6 }, "Spelar norrl\xE4ndsk synth.", { pw: -1, use: "switch", solid: false, mat: "metal", el: true }),
  D("tablew", "Bord", 1.5, 0.75, 0.9, 120, "floor", "inredning", 0, { wood: 80 }, "Fyra ben och en skiva."),
  D("chairw", "Stol", 0.5, 1, 0.5, 60, "floor", "inredning", 0, { wood: 30 }, "Sitt.", { stack: 4 }),
  D("pot", "Krukv\xE4xt", 0.4, 1.1, 0.4, 30, "floor", "inredning", 0, { wood: 10, cloth: 5 }, "Helt laglig.", { mat: "stone" }),
  D("poster", "Affisch", 0.9, 1.2, 0.03, 20, "wall", "inredning", 0, { cloth: 10 }, "Olika motiv varje g\xE5ng.", { solid: false, mat: "cloth", stack: 5 }),
  D("disco", "Discokula", 0.5, 0.6, 0.5, 40, "ceil", "inredning", 1, { metal: 30, tech: 4 }, "G\xF6r vilket k\xF6k som helst till en klubb.", { pw: -1, light: { c: 16739024, i: 0.8, r: 7, y: -0.5 }, solid: false, mat: "glass", el: true })
];
var DEPLOY = Object.fromEntries(defs.map((d) => [d.k, d]));
var LAGER = /* @__PURE__ */ new Set(["cupboard", "box1", "box2"]);
for (const d of defs) {
  DEPLOY_NAME[d.k] = d.n;
  const it = { k: d.k, n: d.n, cat: d.tab === "odling" ? "farm" : d.tab === "teknik" ? "tech" : "build", stack: d.stack ?? (d.tab === "inredning" ? 3 : 5), d: d.d, hot: d.hot };
  ITEMS[d.k] = it;
  RECIPES.push({ out: d.k, n: 1, t: d.t ?? 3 + d.wb * 3, wb: d.wb, in: d.cost, tab: d.tab === "inredning" ? "bygg" : d.tab });
}
var PAVAGG = /* @__PURE__ */ new Set(["switch", "tap", "router", "sensor", "panik"]);

// src/shared/sim/types.ts
var CIV = 0;
var CRIME = 1;
var COP = 2;
var GUARD = 3;
var OK = 0;
var DOWN = 1;
var DEAD = 2;
var JAIL = 3;
var BELT = 6;
var MAIN = 30;
var S_VEST = 30;
var S_MASK = 31;
var S_BAG = 32;
var XTRA = 33;
var INV = 45;

// src/shared/sim/inv.ts
var mk = (k, n3 = 1, d, m) => {
  const o2 = { k, n: n3 };
  if (d !== void 0) o2.d = d;
  if (m !== void 0) o2.m = m;
  return o2;
};
var same = (a, k, d, m) => a.k === k && a.m === m && (a.d ?? -1) === (d ?? -1);
var stackOf = (k) => ITEMS[k]?.stack ?? 1;
function fits(i, k, hasBag2) {
  if (i === S_VEST) return k === "vest1" || k === "vest2";
  if (i === S_MASK) return k === "mask";
  if (i === S_BAG) return k === "bag";
  if (i >= XTRA) return hasBag2 && k !== "bag";
  return true;
}
var hasBag = (a) => a.inv[S_BAG]?.k === "bag";
function addTo(s, k, n3, d, m, order) {
  const st = stackOf(k);
  const idx = order ?? s.map((_, i) => i);
  if (st > 1) for (const i of idx) {
    const q = s[i];
    if (q && same(q, k, d, m) && q.n < st) {
      const t = Math.min(n3, st - q.n);
      q.n += t;
      n3 -= t;
      if (!n3) return 0;
    }
  }
  for (const i of idx) if (!s[i]) {
    const t = Math.min(n3, st);
    s[i] = mk(k, t, d, m);
    n3 -= t;
    if (!n3) return 0;
  }
  return n3;
}
var rum = (s, k, d, m) => {
  const st = stackOf(k);
  let n3 = 0;
  for (const q of s) n3 += !q ? st : same(q, k, d, m) ? Math.max(0, st - q.n) : 0;
  return n3;
};
var MAIN_FIRST = [...Array.from({ length: 24 }, (_, i) => i + 6), ...Array.from({ length: 6 }, (_, i) => i)];
var BELT_FIRST = [...Array.from({ length: 6 }, (_, i) => i), ...Array.from({ length: 24 }, (_, i) => i + 6)];
var EXTRA = Array.from({ length: INV - XTRA }, (_, i) => i + XTRA);
var BELTY = /* @__PURE__ */ new Set(["tool", "gun", "melee", "med", "throw"]);
function give(a, k, n3 = 1, d, m) {
  const base = BELTY.has(ITEMS[k]?.cat ?? "") ? BELT_FIRST : MAIN_FIRST;
  return addTo(a.inv, k, n3, d, m, hasBag(a) ? [...base, ...EXTRA] : base);
}
var count = (s, k) => {
  let n3 = 0;
  for (const q of s) if (q && q.k === k) n3 += q.n;
  return n3;
};
function take(s, k, n3) {
  let left = n3;
  for (let i = s.length - 1; i >= 0 && left > 0; i--) {
    const q = s[i];
    if (!q || q.k !== k) continue;
    const t = Math.min(q.n, left);
    q.n -= t;
    left -= t;
    if (q.n <= 0) s[i] = null;
  }
  return n3 - left;
}
var canPay = (s, c, mul = 1) => Object.entries(c).every(([k, n3]) => count(s, k) >= n3 * mul);
function pay(s, c, mul = 1) {
  if (!canPay(s, c, mul)) return false;
  for (const [k, n3] of Object.entries(c)) take(s, k, n3 * mul);
  return true;
}
var held = (a) => (a.sel >= 0 && a.sel < BELT ? a.inv[a.sel] : null) ?? null;
var heldK = (a) => held(a)?.k ?? "";
function moveSlot(A, i, B2, j, n3, okA, okB) {
  const a = A[i];
  if (!a || i < 0 || j < 0 || i >= A.length || j >= B2.length || A === B2 && i === j) return false;
  if (!okB(j, a.k)) return false;
  const b = B2[j];
  const amt = n3 > 0 ? Math.min(n3, a.n) : a.n;
  if (!b) {
    if (amt === a.n) {
      B2[j] = a;
      A[i] = null;
    } else {
      a.n -= amt;
      B2[j] = mk(a.k, amt, a.d, a.m);
    }
    return true;
  }
  if (same(b, a.k, a.d, a.m) && b.n < stackOf(a.k)) {
    const t = Math.min(amt, stackOf(a.k) - b.n);
    b.n += t;
    a.n -= t;
    if (a.n <= 0) A[i] = null;
    return true;
  }
  if (amt !== a.n || !okA(i, b.k)) return false;
  A[i] = b;
  B2[j] = a;
  return true;
}
function quick(A, i, B2, order) {
  const a = A[i];
  if (!a) return false;
  const left = addTo(B2, a.k, a.n, a.d, a.m, order);
  if (left === a.n) return false;
  if (left) a.n = left;
  else A[i] = null;
  return true;
}
var recipeFor = (k) => RECIPES.findIndex((r) => r.out === k);
var nItems = (s) => s.reduce((n3, q) => n3 + (q ? 1 : 0), 0);
var heavy = (s) => {
  const g = count(s, "gold");
  return g ? Math.max(0.55, 0.9 - g * 0.05) : 1;
};

// src/shared/sim/larm.ts
var KLIPP_T = 6;
var KLIPP_FORT = 3;
var LAGA_T = 4;
var KLIPPT_T = 240;
var ANAR_T = 50;
var TYST_T = 75;
var VILA_T = 120;
function nyaLarm(m) {
  const o2 = [];
  for (const p of m.props) if (p.t === "larmskap") {
    const s = m.shells.find((q) => q.key === p.txt);
    if (s) o2.push({ shell: s.id, namn: nice(s.name), x: p.x, y: p.y, z: p.z, yaw: p.r, till: 0, anar: 0, sagt: false, vila: 0, by: 0 });
  }
  return o2;
}
var larmet = (w2, shell) => w2.larm.find((q) => q.shell === shell);
var klippt = (w2, shell) => {
  const q = larmet(w2, shell);
  return !!q && q.till > w2.t;
};
function lokalen(m, x, z, pad = 0.5) {
  return m.shells.find((s) => {
    const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n3 = Math.sin(s.yaw);
    return Math.abs(dx * c - dz * n3) < s.w / 2 + pad && Math.abs(dx * n3 + dz * c) < s.d / 2 + pad;
  });
}
function tystnad(w2, x, z) {
  if (!w2.larm.some((q) => q.till > w2.t)) return false;
  const s = lokalen(w2.m, x, z);
  return !!s && klippt(w2, s.id) && !w2.alarms.get(s.id)?.told;
}
function larmUse(w2, a, add) {
  for (const q of w2.larm) {
    if (Math.abs(q.x - a.mv.x) > 3 || Math.abs(q.z - a.mv.z) > 3) continue;
    const kl = q.till > w2.t, put = (k, label, dur, sub, bad = false) => add(k, q.shell, label, dur, q.x, q.y + 0.85, q.z, 2.6, 0.7, { sub, ...bad ? { bad } : {} });
    if (a.team === CRIME) {
      if (kl) put("info", "Larmet \xE4r klippt", 0, `${q.namn}, ${minut(q.till - w2.t)} kvar`);
      else if (q.vila > w2.t) put("info", "Larmsk\xE5pet har nytt l\xE5s", 0, `${q.namn}. G\xE5r att klippa om ${minut(q.vila - w2.t)}`);
      else put("klipp", "Klipp larmet", count(a.inv, "wire") ? KLIPP_FORT : KLIPP_T, `${q.namn}. R\xE5nar ni nu f\xE5r polisen veta det ${TYST_T} sekunder senare`, true);
    } else if (a.team === COP) {
      if (kl) put("laga", "Laga larmet", LAGA_T, q.namn);
      else put("info", "Larmet fungerar", 0, q.namn);
    }
  }
}
function klipp(w2, a, shell) {
  const q = larmet(w2, shell);
  if (!q || q.till > w2.t || q.vila > w2.t) return;
  q.till = w2.t + KLIPPT_T;
  q.anar = w2.t + ANAR_T;
  q.sagt = false;
  q.by = a.id;
  w2.snd("zap", q.x, q.y + 1, q.z, 26);
  w2.fx("sparks", q.x, q.y + 0.9, q.z, 40);
  w2.crime(a, 1, "sabotage");
  const al = w2.alarms.get(shell);
  if (al) {
    al.tyst = true;
    if (!al.told) {
      al.jam = Math.max(al.jam, w2.t + TYST_T);
      al.t = al.jam + 90;
    }
    w2.mark("a", shell);
  }
  w2.team(CRIME, `Larmet \xE4r klippt: ${q.namn}. Efter en stund b\xF6rjar polisen undra.`, "good", "Kontakten");
}
function laga(w2, a, shell) {
  const q = larmet(w2, shell);
  if (!q || q.till <= w2.t) return;
  q.till = 0;
  q.sagt = false;
  q.vila = w2.t + VILA_T;
  w2.snd("plug", q.x, q.y + 1, q.z, 14);
  w2.score(COP, 1, "Larm lagat");
  w2.budget += 150;
  w2.team(COP, `${a.name} har lagat larmet: ${q.namn}`, "good", "Larmcentralen");
  w2.team(CRIME, `Polisen har lagat larmet: ${q.namn}`, "bad", "Polisradion");
  const al = w2.alarms.get(shell);
  if (al) {
    al.tyst = false;
    if (!al.told) al.jam = w2.t;
    al.t = Math.max(al.t, w2.t + 60);
  }
}
function stepLarm(w2) {
  for (const q of w2.larm) {
    if (!q.till) continue;
    if (q.till <= w2.t) {
      q.till = 0;
      q.sagt = false;
      q.vila = w2.t + VILA_T / 2;
      w2.team(CRIME, `Reservlarmet har startat: ${q.namn}`, "info", "Kontakten");
      const al = w2.alarms.get(q.shell);
      if (al) al.tyst = false;
      continue;
    }
    if (!q.sagt && w2.t >= q.anar) {
      q.sagt = true;
      w2.team(COP, `Larmfel: ${q.namn}. N\xE5gon kan ha klippt sk\xE5pet p\xE5 taket.`, "cop", "Larmcentralen");
      w2.emit({ e: "ping", tm: COP, x: q.x, y: q.y + 1, z: q.z, k: "tip", r: 12 });
      w2.team(CRIME, `Polisen undrar varf\xF6r larmet \xE4r tyst: ${q.namn}`, "bad", "Polisradion");
    }
  }
}
var larmInfo = (w2, a) => w2.larm.filter((q) => q.till > w2.t && (a.team === CRIME || q.sagt || a.st === OK && dist2(a.mv.x, a.mv.z, q.x, q.z) < 24 && Math.abs(a.mv.y - q.y) < 6)).map((q) => ({ shell: q.shell, t: Math.round(q.till - w2.t), v: +q.sagt }));

// src/shared/data/cars.ts
var FR = [[-0.37, 0.34, -0.12], [0.37, 0.34, -0.12]];
var RE = [[-0.38, 0.38, 0.78], [0.38, 0.38, 0.78]];
var LO = [[-0.38, 0.17, 0.12], [0.38, 0.17, 0.12]];
var C = (n3, hw, hl, h, top, acc2, grip, hp, seats, trunk, o2 = {}) => ({ n: n3, hw, hl, h, wb: hl * 1.18, top, acc: acc2, grip, hp, seats, trunk, wr: 0.33, ram: 1, ...o2 });
var CARS = {
  hatch: C("Halvkombi", 0.86, 1.98, 1.46, 29, 6.2, 15, 420, [...FR, ...RE], 12),
  sedan: C("Sedan", 0.9, 2.34, 1.42, 33, 7, 15, 480, [...FR, ...RE], 18),
  taxi: C("Taxi", 0.9, 2.34, 1.42, 33, 7, 15, 480, [...FR, ...RE], 18),
  wagon: C("Kombi", 0.91, 2.42, 1.5, 32, 6.8, 15, 520, [...FR, ...RE], 24),
  sport: C("Sportbil", 0.94, 2.2, 1.2, 46, 12, 19, 400, LO, 6),
  van: C("Sk\xE5pbil", 0.98, 2.55, 2.15, 27, 5, 13, 700, [[-0.42, 0.85, -1.15], [0.42, 0.85, -1.15], [-0.45, 0.7, 0.4], [0.45, 0.7, 0.4]], 36, { wr: 0.35 }),
  pickup: C("Pickup", 0.96, 2.62, 1.82, 31, 7.2, 14, 720, [[-0.4, 0.7, -0.35], [0.4, 0.7, -0.35], [-0.5, 1.1, 1.5], [0.5, 1.1, 1.5]], 24, { wr: 0.4 }),
  epa: C("EPA-traktor", 0.88, 2.28, 1.5, 18, 5.5, 12, 640, [...FR, [-0.4, 0.95, 1.35], [0.4, 0.95, 1.35]], 18),
  moped: C("Moped", 0.34, 0.95, 1.1, 21, 7.5, 13, 160, [[0, 0.72, 0.1], [0, 0.78, 0.55]], 3, { two: true, wr: 0.28 }),
  police: C("Polisbil", 0.92, 2.42, 1.5, 40, 9.2, 18, 750, [...FR, ...RE], 24, { cop: true }),
  policevan: C("Piket", 1, 2.6, 2.35, 33, 7, 15, 1100, [[-0.45, 0.85, -1.2], [0.45, 0.85, -1.2], [-0.5, 0.75, 0.3], [0.5, 0.75, 0.3]], 48, { cop: true, wr: 0.36 }),
  armored: C("V\xE4rdetransport", 1.12, 3.05, 2.75, 22, 4, 12, 2600, [[-0.48, 1.06, -1.22], [0.48, 1.06, -1.22]], 0, { wr: 0.42 })
};
var CAR_COLS = [2830134, 13225168, 11740718, 2379916, 15656658, 6126162, 14251819, 7161232, 2789512, 15121205, 8368854, 7216947, 10473652, 9132602];
var PASSAR = { sport: [2, 6, 7, 8, 9, 0], van: [1, 4, 4, 3, 10, 6], pickup: [2, 5, 13, 3, 1, 10], epa: [2, 13, 10, 12, 6], moped: [2, 8, 9, 12, 3] };
function carCol(k, r) {
  const p = PASSAR[k];
  return p ? p[r.int(0, p.length - 1)] : r.int(0, CAR_COLS.length - 1);
}

// src/shared/data/kund.ts
var LUCKA_VAROR = { pack: [1, 3], weed: [2, 5], moon: [1, 1] };
var LUCKA_PLATS = [0, 1, 2, 3, 4];
var KASSA = 5;
var luckPris = (k, rykte2) => Math.round((ITEMS[k]?.v ?? 0) * (k === "moon" ? 0.85 : 1) * (1 + 0.25 * rykte2));
var L_STANGD = 0;
var L_SLUT = 1;
var L_OPPEN = 2;
var L_KUNDER = 3;
var L_POLIS = 4;
var L_VAG = 5;
var L_RAZZIA = 6;

// src/shared/world/collide.ts
var SK_BOX = 0;
var SK_CYL = 1;
var SK_TRI = 2;
var F_MOVE = 1;
var F_SHOT = 2;
var F_SIGHT = 4;
var F_GLASS = 8;
var F_NOBUILD = 32;
var F_LOS = 64;
var F_LADDER = 128;
var F_BRANT = 256;
var F_MJUK = 512;
var F_SOLID = F_MOVE | F_SHOT | F_SIGHT;
var CELL = 4;
var GRID = 176;
var HALF = GRID * CELL / 2;
function boxShape(x, z, y0, y1, hx, hz, yaw = 0, f = F_SOLID, mat = "stone", own3 = 0) {
  return { id: 0, k: SK_BOX, x, z, y0, y1, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), slope: 0, th: 0, pts: null, f, mat, own: own3, r: Math.hypot(hx, hz), q: 0 };
}
function rampShape(x, z, yLow, yHigh, hx, hz, yaw, th = 0, f = F_SOLID, mat = "stone", own3 = 0) {
  const s = boxShape(x, z, yLow - (th > 0 ? th : 0.3), (yLow + yHigh) / 2, hx, hz, yaw, f, mat, own3);
  s.slope = (yHigh - yLow) / 2;
  s.th = th;
  return s;
}
function cylShape(x, z, y0, y1, r, f = F_SOLID, mat = "stone", own3 = 0) {
  return { id: 0, k: SK_CYL, x, z, y0, y1, hx: r, hz: r, c: 1, s: 0, slope: 0, th: 0, pts: null, f, mat, own: own3, r, q: 0 };
}
function triShape(x, z, y0, y1, pts, yaw, f = F_SOLID, mat = "stone", own3 = 0) {
  let r = 0;
  for (let i = 0; i < 6; i += 2) r = Math.max(r, Math.hypot(pts[i], pts[i + 1]));
  return { id: 0, k: SK_TRI, x, z, y0, y1, hx: r, hz: r, c: Math.cos(yaw), s: Math.sin(yaw), slope: 0, th: 0, pts, f, mat, own: own3, r, q: 0 };
}
function toLocal(s, x, z) {
  const dx = x - s.x, dz = z - s.z;
  return [dx * s.c - dz * s.s, dx * s.s + dz * s.c];
}
function toWorldDir(s, lx, lz) {
  return [lx * s.c + lz * s.s, -lx * s.s + lz * s.c];
}
var CollisionWorld = class {
  constructor(height) {
    this.height = height;
  }
  height;
  cells = new Array(GRID * GRID);
  stamp = 1;
  nextId = 1;
  shapes = /* @__PURE__ */ new Map();
  /** Rörliga hinder (fordon). Testas linjärt. */
  dynamic = [];
  /** Stegar. De ligger utanför rutnätet, så inget annat märker av dem. */
  stegar = [];
  /** Linorna mellan taken, i nummerordning. */
  linor = [];
  /** Grävda gångar under marken. Den som är där nere ser, skjuter och går bara i sin egen gång. */
  gangar = [];
  /** Lösa saker, efter nummer i kartans lista över rekvisita. */
  losa = /* @__PURE__ */ new Map();
  /** Anropas när en bil kör omkull något löst. broms = så stor del av farten som är kvar efteråt. */
  onLos = null;
  ci(v) {
    return clamp(Math.floor((v + HALF) / CELL), 0, GRID - 1);
  }
  add(s) {
    s.id = this.nextId++;
    this.shapes.set(s.id, s);
    if (s.f === F_LADDER) {
      this.stegar.push(s);
      return s;
    }
    const x0 = this.ci(s.x - s.r), x1 = this.ci(s.x + s.r), z0 = this.ci(s.z - s.r), z1 = this.ci(s.z + s.r);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const i = z * GRID + x;
      (this.cells[i] ??= []).push(s);
    }
    return s;
  }
  remove(s) {
    if (!this.shapes.delete(s.id)) return;
    if (s.f === F_LADDER) {
      const i = this.stegar.indexOf(s);
      if (i >= 0) this.stegar.splice(i, 1);
      return;
    }
    const x0 = this.ci(s.x - s.r), x1 = this.ci(s.x + s.r), z0 = this.ci(s.z - s.r), z1 = this.ci(s.z + s.r);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const a = this.cells[z * GRID + x];
      if (!a) continue;
      const k = a.indexOf(s);
      if (k >= 0) {
        a[k] = a[a.length - 1];
        a.pop();
      }
    }
  }
  /** Alla former vars celler överlappar rutan. Varje form högst en gång. */
  query(x0, z0, x1, z1, out) {
    out.length = 0;
    const st = ++this.stamp;
    const a = this.ci(x0), b = this.ci(x1), c = this.ci(z0), d = this.ci(z1);
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) {
      const list2 = this.cells[z * GRID + x];
      if (!list2) continue;
      for (let i = 0; i < list2.length; i++) {
        const s = list2[i];
        if (s.q === st) continue;
        s.q = st;
        out.push(s);
      }
    }
    for (const s of this.dynamic) if (s.x + s.r > x0 && s.x - s.r < x1 && s.z + s.r > z0 && s.z - s.r < z1) out.push(s);
    return out;
  }
  /** Ovansidans höjd i en given världspunkt (utan kontroll att punkten ligger inom formen). */
  topAt(s, x, z) {
    if (s.slope === 0) return s.y1;
    const lz = (x - s.x) * s.s + (z - s.z) * s.c;
    return s.y1 + s.slope * clamp(lz / s.hz, -1, 1);
  }
  /** Är cirkeln (x,z,r) i kontakt med formens fotavtryck? */
  overlapXZ(s, x, z, r) {
    if (s.k === SK_CYL) return (x - s.x) ** 2 + (z - s.z) ** 2 < (s.hx + r) ** 2;
    const [lx, lz] = toLocal(s, x, z);
    if (s.k === SK_BOX) {
      const dx = Math.max(Math.abs(lx) - s.hx, 0), dz = Math.max(Math.abs(lz) - s.hz, 0);
      return dx * dx + dz * dz < r * r;
    }
    const p = s.pts;
    let max = -1e9;
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
      const ex = bx - ax, ez = bz - az, l = Math.hypot(ex, ez);
      const d = ((lx - ax) * ez - (lz - az) * ex) / l;
      if (d > max) max = d;
    }
    return max < r;
  }
  tmp = [];
  /**
   * Högsta gångbara yta under en cirkel, sökt nedåt från yMax.
   * Returnerar höjd och formen (null = terräng).
   */
  ground(x, z, r, yMax, ignoreOwn = 0) {
    let y = this.height(x, z), best = null;
    const list2 = this.query(x - r, z - r, x + r, z + r, this.tmp);
    for (const s of list2) {
      if (!(s.f & F_MOVE) || ignoreOwn && s.own === ignoreOwn) continue;
      const top = this.topAt(s, x, z);
      if (top > yMax || top <= y || !this.overlapXZ(s, x, z, r)) continue;
      y = top;
      best = s;
    }
    return { y, s: best };
  }
  /** Lägsta undersida ovanför yMin inom cirkeln (tak). */
  ceiling(x, z, r, yMin, ignoreOwn = 0) {
    let y = 1e9;
    const list2 = this.query(x - r, z - r, x + r, z + r, this.tmp);
    for (const s of list2) {
      if (!(s.f & F_MOVE) || ignoreOwn && s.own === ignoreOwn) continue;
      const b = s.th > 0 ? this.topAt(s, x, z) - s.th : s.y0;
      if (b < yMin || b >= y || !this.overlapXZ(s, x, z, r)) continue;
      y = b;
    }
    return y;
  }
  /**
   * Knuffar ut en stående cylinder ur alla former i höjdspannet [yLo,yHi].
   * Muterar p. Returnerar sant om något träffades, med total normal i n.
   */
  pushOut(p, r, yLo, yHi, n3, ignoreOwn = 0) {
    let hit = false;
    n3.x = 0;
    n3.z = 0;
    for (let it = 0; it < 4; it++) {
      const list2 = this.query(p.x - r, p.z - r, p.x + r, p.z + r, this.tmp);
      let any = false;
      for (const s of list2) {
        if (!(s.f & F_MOVE) || ignoreOwn && s.own === ignoreOwn) continue;
        const top = s.slope !== 0 ? this.topAt(s, p.x, p.z) : s.y1;
        const bot = s.th > 0 ? top - s.th : s.y0;
        if (top <= yLo || bot >= yHi) continue;
        let nx = 0, nz = 0, depth = 0;
        if (s.k === SK_CYL) {
          const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), R3 = s.hx + r;
          if (d >= R3) continue;
          if (d > 1e-5) {
            nx = dx / d;
            nz = dz / d;
          } else {
            nx = 1;
          }
          depth = R3 - d;
        } else if (s.k === SK_BOX) {
          const [lx, lz] = toLocal(s, p.x, p.z);
          const qx = clamp(lx, -s.hx, s.hx), qz = clamp(lz, -s.hz, s.hz);
          const dx = lx - qx, dz = lz - qz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          let lnx = 0, lnz = 0;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2);
            lnx = dx / d;
            lnz = dz / d;
            depth = r - d;
          } else {
            const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz);
            if (px < pz) {
              lnx = lx < 0 ? -1 : 1;
              depth = px + r;
            } else {
              lnz = lz < 0 ? -1 : 1;
              depth = pz + r;
            }
          }
          [nx, nz] = toWorldDir(s, lnx, lnz);
        } else {
          const [lx, lz] = toLocal(s, p.x, p.z);
          const q = s.pts;
          let max = -1e9, mx = 0, mz = 0;
          for (let i = 0; i < 3; i++) {
            const j = (i + 1) % 3;
            const ax = q[i * 2], az = q[i * 2 + 1], ex = q[j * 2] - ax, ez = q[j * 2 + 1] - az, l = Math.hypot(ex, ez);
            const d = ((lx - ax) * ez - (lz - az) * ex) / l;
            if (d > max) {
              max = d;
              mx = ez / l;
              mz = -ex / l;
            }
          }
          if (max >= r) continue;
          depth = r - max;
          [nx, nz] = toWorldDir(s, mx, mz);
        }
        p.x += nx * depth;
        p.z += nz * depth;
        n3.x += nx;
        n3.z += nz;
        any = hit = true;
      }
      if (!any) break;
    }
    return hit;
  }
  /** Skärning stråle mot en form. Returnerar t eller -1, normal i out. */
  rayShape(s, ox, oy, oz, dx, dy, dz, max, out) {
    if (s.k === SK_CYL) {
      const px = ox - s.x, pz = oz - s.z;
      const a = dx * dx + dz * dz, b = px * dx + pz * dz, c = px * px + pz * pz - s.hx * s.hx;
      let best = -1;
      if (a > 1e-9) {
        const D7 = b * b - a * c;
        if (D7 < 0) return -1;
        const t = (-b - Math.sqrt(D7)) / a;
        if (t >= 0 && t < max) {
          const y = oy + dy * t;
          if (y >= s.y0 && y <= s.y1) {
            best = t;
            out.x = (px + dx * t) / s.hx;
            out.y = 0;
            out.z = (pz + dz * t) / s.hx;
          }
        }
      }
      if (best < 0 && Math.abs(dy) > 1e-9) {
        const t = ((dy < 0 ? s.y1 : s.y0) - oy) / dy;
        if (t >= 0 && t < max && (px + dx * t) ** 2 + (pz + dz * t) ** 2 <= s.hx * s.hx) {
          best = t;
          out.x = 0;
          out.y = dy < 0 ? 1 : -1;
          out.z = 0;
        }
      }
      return best;
    }
    const lx = (ox - s.x) * s.c - (oz - s.z) * s.s, lz = (ox - s.x) * s.s + (oz - s.z) * s.c;
    const vx = dx * s.c - dz * s.s, vz = dx * s.s + dz * s.c;
    let t0 = 0, t1 = max, nx = 0, ny = 0, nz = 0;
    const clip = (px, py, pz, d) => {
      const den = px * vx + py * dy + pz * vz;
      const num2 = d - (px * lx + py * oy + pz * lz);
      if (Math.abs(den) < 1e-9) return num2 >= 0;
      const t = num2 / den;
      if (den < 0) {
        if (t > t0) {
          t0 = t;
          nx = px;
          ny = py;
          nz = pz;
        }
      } else if (t < t1) t1 = t;
      return t0 <= t1;
    };
    if (s.k === SK_BOX) {
      if (!clip(1, 0, 0, s.hx) || !clip(-1, 0, 0, s.hx) || !clip(0, 0, 1, s.hz) || !clip(0, 0, -1, s.hz)) return -1;
    } else {
      const p = s.pts;
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const ax = p[i * 2], az = p[i * 2 + 1], ex = p[j * 2] - ax, ez = p[j * 2 + 1] - az, l = Math.hypot(ex, ez);
        const mx = ez / l, mz = -ex / l;
        if (!clip(mx, 0, mz, mx * ax + mz * az)) return -1;
      }
    }
    if (s.slope !== 0) {
      const k = -s.slope / s.hz, l = Math.hypot(k, 1);
      if (!clip(0, 1 / l, k / l, s.y1 / l)) return -1;
      if (s.th > 0) {
        if (!clip(0, -1 / l, -k / l, -(s.y1 - s.th) / l)) return -1;
      } else if (!clip(0, -1, 0, -s.y0)) return -1;
    } else if (!clip(0, 1, 0, s.y1) || !clip(0, -1, 0, -s.y0)) return -1;
    if (t0 <= 0) return -1;
    const w2 = toWorldDir(s, nx, nz);
    out.x = w2[0];
    out.y = ny;
    out.z = w2[1];
    return t0;
  }
  rayN = { x: 0, y: 0, z: 0 };
  /** Gången som en punkt under marken ligger i. */
  gangVid(x, y, z) {
    for (const g of this.gangar) if (g.inne(x, y, z)) return g;
    return null;
  }
  /** Närmaste träff längs strålen (riktningen ska vara normerad). */
  raycast(ox, oy, oz, dx, dy, dz, max, mask = F_SHOT, ignoreOwn = 0, filter) {
    if (this.gangar.length) {
      const g = this.gangVid(ox, oy, oz);
      if (g) {
        const h = g.strale(ox, oy, oz, dx, dy, dz, max);
        return h && { t: h.t, x: ox + dx * h.t, y: oy + dy * h.t, z: oz + dz * h.t, nx: h.nx, ny: h.ny, nz: h.nz, shape: null, gang: g, front: h.front };
      }
    }
    let best = max, bs = null, found = false, bnx = 0, bny = 0, bnz = 0;
    const st = ++this.stamp;
    const n3 = this.rayN;
    const test = (s) => {
      if (s.q === st) return;
      s.q = st;
      if (!(s.f & mask) || ignoreOwn && s.own === ignoreOwn || filter && !filter(s)) return;
      const t2 = this.rayShape(s, ox, oy, oz, dx, dy, dz, best, n3);
      if (t2 >= 0 && t2 < best) {
        best = t2;
        bs = s;
        found = true;
        bnx = n3.x;
        bny = n3.y;
        bnz = n3.z;
      }
    };
    for (const s of this.dynamic) test(s);
    let cx = Math.floor((ox + HALF) / CELL), cz = Math.floor((oz + HALF) / CELL);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : 1e9, tdz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : 1e9;
    let tx = Math.abs(dx) > 1e-9 ? ((cx + (dx > 0 ? 1 : 0)) * CELL - HALF - ox) / dx : 1e9;
    let tz = Math.abs(dz) > 1e-9 ? ((cz + (dz > 0 ? 1 : 0)) * CELL - HALF - oz) / dz : 1e9;
    let t = 0;
    for (let i = 0; i < 400 && t < best; i++) {
      if (cx >= 0 && cz >= 0 && cx < GRID && cz < GRID) {
        const list2 = this.cells[cz * GRID + cx];
        if (list2) for (let k = 0; k < list2.length; k++) test(list2[k]);
      }
      if (tx < tz) {
        t = tx;
        tx += tdx;
        cx += sx;
      } else {
        t = tz;
        tz += tdz;
        cz += sz;
      }
    }
    const step = 1.5;
    let pt2 = 0, ph = oy - this.height(ox, oz);
    if (ph >= 0 && (dy < 0.35 || ph < 12)) {
      for (let q = step; pt2 < best; q += step) {
        const tt = Math.min(q, best);
        const h = oy + dy * tt - this.height(ox + dx * tt, oz + dz * tt);
        if (h < 0) {
          let a = pt2, b = tt;
          for (let k = 0; k < 7; k++) {
            const m = (a + b) / 2;
            if (oy + dy * m - this.height(ox + dx * m, oz + dz * m) < 0) b = m;
            else a = m;
          }
          best = a;
          bs = null;
          found = true;
          const X = ox + dx * a, Z = oz + dz * a, e = 0.6;
          const gx = this.height(X - e, Z) - this.height(X + e, Z), gz = this.height(X, Z - e) - this.height(X, Z + e);
          const l = Math.hypot(gx, 2 * e, gz);
          bnx = gx / l;
          bny = 2 * e / l;
          bnz = gz / l;
          break;
        }
        pt2 = tt;
        if (tt >= best) break;
      }
    }
    if (!found) return null;
    return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx: bnx, ny: bny, nz: bnz, shape: bs };
  }
  /** Fri sikt mellan två punkter? */
  los(ax, ay, az, bx, by, bz, mask = F_SIGHT, ignoreOwn = 0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz);
    if (l < 0.01) return true;
    return this.raycast(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, mask, ignoreOwn) === null;
  }
  /** Överlappar en orienterad låda någon form? Används för byggplacering. */
  overlapBox(x, z, y0, y1, hx, hz, yaw, mask, filter) {
    const r = Math.hypot(hx, hz);
    const list2 = this.query(x - r, z - r, x + r, z + r, this.tmp);
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    for (const s of list2) {
      if (!(s.f & mask) || filter && !filter(s)) continue;
      if (s.y1 + Math.abs(s.slope) <= y0 || s.y0 >= y1) continue;
      if (s.k === SK_CYL) {
        const dx = s.x - x, dz = s.z - z;
        const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
        const qx = Math.max(Math.abs(lx) - hx, 0), qz = Math.max(Math.abs(lz) - hz, 0);
        if (qx * qx + qz * qz < s.hx * s.hx) return s;
        continue;
      }
      if (satOverlap(x, z, hx, hz, c, sn, s)) return s;
    }
    return null;
  }
};
function satOverlap(x, z, hx, hz, c, sn, s) {
  const A = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const lx = a * hx, lz = b * hz;
    A.push(x + lx * c + lz * sn, z - lx * sn + lz * c);
  }
  const B2 = shapeCorners(s);
  return !separated(A, B2) && !separated(B2, A);
}
function shapeCorners(s) {
  const out = [];
  if (s.k === SK_TRI) {
    for (let i = 0; i < 3; i++) {
      const w2 = toWorldDir(s, s.pts[i * 2], s.pts[i * 2 + 1]);
      out.push(s.x + w2[0], s.z + w2[1]);
    }
  } else {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const w2 = toWorldDir(s, a * s.hx, b * s.hz);
      out.push(s.x + w2[0], s.z + w2[1]);
    }
  }
  return out;
}
function separated(A, B2) {
  const n3 = A.length / 2;
  for (let i = 0; i < n3; i++) {
    const j = (i + 1) % n3;
    const ex = A[j * 2] - A[i * 2], ez = A[j * 2 + 1] - A[i * 2 + 1];
    const nx = ez, nz = -ex;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = 0; k < A.length; k += 2) {
      const p = A[k] * nx + A[k + 1] * nz;
      if (p < a0) a0 = p;
      if (p > a1) a1 = p;
    }
    for (let k = 0; k < B2.length; k += 2) {
      const p = B2[k] * nx + B2[k + 1] * nz;
      if (p < b0) b0 = p;
      if (p > b1) b1 = p;
    }
    if (a1 <= b0 + 1e-4 || b1 <= a0 + 1e-4) return true;
  }
  return false;
}

// src/shared/world/gang.ts
var GANG_B = 0.95;
var GANG_H = 2.15;
var GANG_DJUP = 2.7;
var TACKE = 2.95;
var SCHAKT = 0.55;
var GROP = 1.7;
var GANG_MIN = 6;
var GANG_MAX = 45;
var r3 = (n3) => Math.round(n3 * 1e3) / 1e3;
var Gang = class {
  constructor(id, a, b, h) {
    this.id = id;
    [this.ax, this.ay, this.az] = a.map(r3);
    [this.bx, this.by, this.bz] = b.map(r3);
    const dx = this.bx - this.ax, dz = this.bz - this.az;
    this.L = Math.sqrt(dx * dx + dz * dz) || 1;
    this.ux = dx / this.L;
    this.uz = dz / this.L;
    const n3 = Math.max(2, Math.ceil(this.L / 1.5));
    this.st = this.L / n3;
    for (let i = 0; i <= n3; i++) {
      const s = i * this.st;
      let y = this.ay + (this.by - this.ay) * (i / n3) - GANG_DJUP;
      for (const u of [-GANG_B, 0, GANG_B]) y = Math.min(y, h(this.px(s, u), this.pz(s, u)) - TACKE);
      this.g.push(y);
    }
    const max = this.st * 0.5;
    for (let i = 1; i <= n3; i++) this.g[i] = Math.min(this.g[i], this.g[i - 1] + max);
    for (let i = n3 - 1; i >= 0; i--) this.g[i] = Math.min(this.g[i], this.g[i + 1] + max);
  }
  id;
  L;
  /** riktningen från första luckan till den andra */
  ux;
  uz;
  ax;
  ay;
  az;
  bx;
  by;
  bz;
  /** Grävda meter från varje lucka. */
  da = 0;
  db = 0;
  g = [];
  st;
  px(s, u) {
    return this.ax + this.ux * s - this.uz * u;
  }
  pz(s, u) {
    return this.az + this.uz * s + this.ux * u;
  }
  /** Läget längs gången, 0 vid första luckan, och åt sidan. */
  langs(x, z) {
    return (x - this.ax) * this.ux + (z - this.az) * this.uz;
  }
  sida(x, z) {
    return (z - this.az) * this.ux - (x - this.ax) * this.uz;
  }
  golv(s) {
    const q = clamp(s / this.st, 0, this.g.length - 1), i = Math.min(this.g.length - 2, Math.floor(q)), f = q - i;
    return this.g[i] + (this.g[i + 1] - this.g[i]) * f;
  }
  get klar() {
    return this.da + this.db >= this.L - 0.01;
  }
  /** Den öppna biten på den sida där s ligger. */
  oppen(s) {
    return this.klar ? [-SCHAKT, this.L + SCHAKT] : s < (this.da + this.L - this.db) / 2 ? [-SCHAKT, this.da] : [this.L - this.db, this.L + SCHAKT];
  }
  /** Höjden på luckan i den ände som ligger närmast. */
  lucka(s) {
    return s < this.L / 2 ? this.ay : this.by;
  }
  /** Avståndet till närmaste schakts mitt. */
  schakt(s) {
    return s < this.L / 2 ? Math.abs(s) : Math.abs(s - this.L);
  }
  tak(s, u) {
    return this.schakt(s) < SCHAKT && Math.abs(u) < SCHAKT ? this.lucka(s) : this.golv(s) + GANG_H;
  }
  /** Ligger punkten nere i gången? */
  inne(x, y, z) {
    const s = this.langs(x, z);
    if (s < -SCHAKT - 0.05 || s > this.L + SCHAKT + 0.05) return false;
    const u = this.sida(x, z);
    return Math.abs(u) < GANG_B + 0.05 && y > this.golv(s) - 0.3 && y < this.tak(s, u);
  }
  /** Stråle inifrån gången. Träffar alltid något om max räcker till. */
  strale(ox, oy, oz, dx, dy, dz, max) {
    const s0 = this.langs(ox, oz), u0 = this.sida(ox, oz), ds2 = dx * this.ux + dz * this.uz, du = dz * this.ux - dx * this.uz, [lo, hi] = this.oppen(s0);
    let t = max, k = 0;
    if (Math.abs(du) > 1e-6) {
      const q = ((du > 0 ? GANG_B : -GANG_B) - u0) / du;
      if (q < t) {
        t = Math.max(0, q);
        k = 1;
      }
    }
    if (Math.abs(ds2) > 1e-6) {
      const q = ((ds2 > 0 ? hi : lo) - s0) / ds2;
      if (q < t) {
        t = Math.max(0, q);
        k = 2;
      }
    }
    const ut3 = (q) => {
      const s = s0 + ds2 * q, y = oy + dy * q;
      return y < this.golv(s) ? 3 : y > this.tak(s, u0 + du * q) ? 4 : 0;
    };
    for (let a = 0; a < t; ) {
      let b = Math.min(t, a + 0.25);
      const e = ut3(b);
      if (!e) {
        a = b;
        continue;
      }
      for (let i = 0; i < 6; i++) {
        const m = (a + b) / 2;
        if (ut3(m)) b = m;
        else a = m;
      }
      t = a;
      k = e;
      break;
    }
    if (!k) return null;
    const f = k === 2 && !this.klar && (ds2 > 0 ? hi < this.L : lo > 0);
    return k === 1 ? { t, nx: du > 0 ? this.uz : -this.uz, ny: 0, nz: du > 0 ? -this.ux : this.ux, front: false } : k === 2 ? { t, nx: ds2 > 0 ? -this.ux : this.ux, ny: 0, nz: ds2 > 0 ? -this.uz : this.uz, front: f } : { t, nx: 0, ny: k === 3 ? 1 : -1, nz: 0, front: false };
  }
};

// src/shared/world/interior.ts
var H = Math.PI / 2;
var U2 = Math.PI;
var HANDEL = [
  ["rug", -0.7, 1.6, 0, { w: 2.7, d: 1.7, txt: "frans" }],
  ["stove", 3.95, -0.4, -H, { h: 3.1 }],
  ["jars", -4.34, -1.3, H, { y: 1.35, w: 2 }],
  ["sacks", -4, 1.35, H],
  ["applebarrel", -3.3, 0.2],
  ["lantern", -2.6, 1.2, 0, { y: 2.98 }],
  ["lantern", 2.2, 1.2, 0, { y: 2.98 }],
  ["clock", 1.7, -3.33, 0, { y: 2.45, c: 12159548 }],
  ["painting", 4.33, 2.2, -H, { y: 2.2, w: 0.9, txt: "tavla3", v: 0.1 }]
];
var ROOMS = {
  polis: {
    items: [
      // Entréhallen
      ["logo", 0, 11.4, 0, { w: 3.6 }],
      ["crest", 0, 5.1, 0, { y: 3.4, w: 1.36 }],
      ["pillar", -5.4, 7.6],
      ["pillar", 5.4, 7.6],
      ["pillar", -5.4, 12.2],
      ["pillar", 5.4, 12.2],
      ["gate", 3.2, 8],
      ["belt", 4.36, 8.05],
      ["ticket", 2.7, 10.4, 0.2],
      ["number", -3.6, 9.2, 0, { y: 4.2 }],
      ["filecab", 2.3, 5.45],
      ["filecab", -2.35, 5.45],
      ["screen", -7.6, 5.11, 0, { y: 3.18, w: 2.3, txt: "lage" }],
      ["pressbord", -7.6, 6.15, 0],
      ["notice", -10.4, 5.13, 0, { y: 1.9, w: 1.7 }],
      ["screen", 7.6, 5.11, 0, { y: 2.55, w: 2.1, txt: "nyhet" }],
      ["clock", 3.9, 5.12, 0, { y: 3.1, s: 1.2 }],
      ["sale", 10.2, 5.13, 0, { y: 2, txt: "rea", w: 0.62 }],
      ["rug", -9.6, 10.9, 0, { w: 3.2, d: 3, c: 2312046 }],
      ["lowtable", -9.4, 11, 0],
      ["armchair", -11.1, 11, H, { c: 4020344 }],
      ["armchair", -9.4, 9.2, 0, { c: 4020344 }],
      ["rug", 10, 10.6, 0, { w: 2.9, d: 3.2, c: 2312046 }],
      ["sofa", 11.3, 10.6, -H, { w: 2.4 }],
      ["lowtable", 9.7, 10.6, H],
      ["cooler", 11.6, 8.2, -H],
      ["vending", -11.45, 8, H],
      ["plantbig", -2.15, 14.35],
      ["plantbig", 2.15, 14.35],
      ["dome", -6, 6.2, 0, { y: 4.2 }],
      ["dome", 6, 6.2, 0, { y: 4.2 }],
      ["dome", 0, 13.4, 0, { y: 4.2 }],
      // Vapenrummet
      ["vests", -9.3, 4.5, U2],
      ["ammo", -6.5, 4.6, U2, { w: 2 }],
      ["helmets", -6.5, 4.88, U2, { y: 2.45, w: 2 }],
      ["radios", -1.82, 3, -H, { y: 1.45 }],
      ["target", -1.82, -1.6, -H, { y: 1.75 }],
      ["target", -1.82, -2.4, -H, { y: 1.75 }],
      ["lockbench", -6, -2.3, 0, { w: 3.4 }],
      ["clock", -10.6, -3.88, 0, { y: 2.8 }],
      ["dome", -2.4, -3.4, 0, { y: 4.2 }],
      ["vaggtext", -11.84, 1, H, { y: 3, w: 4.6, h: 0.62, txt: "VAPENRUM" }],
      ["trumma", -4.6, 0.5, H, { y: 4.2, w: 8.8 }],
      // Bevisrummet
      ["binders", -9.4, -4.3, U2, { w: 2 }],
      ["filecab", -7.6, -4.45, U2],
      ["bike", -3.6, -13.2, 0.5],
      ["techcrate", -9, -10, 0.4],
      ["screen", -1.82, -12.4, -H, { y: 2.1, w: 1.5, txt: "kamera" }],
      ["wrapped", -3, -11, 0.1, { v: 0.2 }],
      ["dome", -11.4, -4.6, 0, { y: 4.2 }],
      ["vaggtext", -7, -14.84, 0, { y: 2.95, w: 3.2, h: 0.62, txt: "BESLAG" }],
      ["trumma", -4.2, -9.5, H, { y: 4.2, w: 10.8 }],
      // Korridoren
      ["notice", 1.58, -2.6, -H, { y: 1.95, w: 1.7 }],
      ["whiteboard", -1.58, -4.6, H, { y: 1.95, w: 1.7 }],
      ["painting", 1.6, 2.9, -H, { y: 2, w: 0.62, txt: "tavla2", v: 0.9 }],
      ["exit", 0, -14.84, 0, { y: 2.85 }],
      ["clock", 1.6, -9.4, -H, { y: 2.9 }],
      ["dome", 0, -5, 0, { y: 4.2 }],
      // Spaningsrummet
      ["rug", 6, 0.7, 0, { w: 4.8, d: 3, c: 3813202 }],
      ["station", 9.3, -2.55, H, { v: 0.9 }],
      ["binders", 5, 4.66, U2, { w: 2.4 }],
      ["filecab", 7.2, 4.6, U2],
      ["copier", 9.4, 4.55, U2],
      ["whiteboard", 4.2, -3.88, 0, { y: 1.85, w: 1.9 }],
      ["screen", 8.9, -3.88, 0, { y: 2.55, w: 2.7, txt: "lage" }],
      ["notice", 1.82, -2.3, H, { y: 1.85, w: 1.8 }],
      ["clock", 7.2, 4.88, U2, { y: 2.8 }],
      ["plantbig", 11.45, -3.5],
      ["dome", 2.2, 4.5, 0, { y: 4.2 }],
      ["chair", 5.1, -0.4, 0.15],
      ["chair", 7.2, -0.35, -0.2],
      ["trumma", 3.1, 0.5, H, { y: 4.2, w: 8.8 }],
      // Cellerna
      ["scratches", 7.2, -4.12, U2, { y: 1.75 }],
      ["scratches", 6.4, -9.52, U2, { y: 1.7 }],
      ["cellbord", 5.4, -8.35, 0.06],
      ["cellbord", 5.4, -14, -0.05],
      ["vaggtext", 1.58, -6.6, -H, { y: 3, w: 1.7, h: 0.4, txt: "CELL 1" }],
      ["vaggtext", 1.58, -12, -H, { y: 3, w: 1.7, h: 0.4, txt: "CELL 2" }],
      ["gallerfonster", 11.86, -7.2, -H, { y: 2.95, w: 1.2, h: 0.62 }],
      ["gallerfonster", 11.86, -11.9, -H, { y: 2.95, w: 1.2, h: 0.62 }]
    ],
    glow: [[0, 3.1, 6.4, 4887807, 0.5, 5]]
  },
  gomstalle: {
    items: [
      // Verkstaden
      ["project", -3, 0.5],
      ["oil", -3.1, 0.6, 0.3, { w: 1.8 }],
      ["oil", -1.9, 2.9, 1.2, { w: 1.2 }],
      ["workbench", -1.5, -4.42, 0, { w: 2.5 }],
      ["stashbox", 1.4, -4.42],
      ["toolcab", -6.08, -2.75, H],
      ["boombox", -6.1, -2.75, H, { y: 1 }],
      ["hoist", -5.6, 1.5, 0],
      ["worklight", -0.9, -1.5, -0.8],
      ["fusebox", 0.15, -4.84, 0, { y: 1.7 }],
      ["pipes", 0.4, -4.84, 0, { y: 3.3, w: 4.6 }],
      ["spraycans", -0.1, 4.45],
      ["shelving", 6.05, -1.75, -H, { w: 1.6 }],
      ["drums", -4.2, -4.18, 0.04],
      ["garderob", 2.68, -4.57],
      // Vardagsrummet
      ["rug", 5.1, 2.9, 0, { w: 2.6, d: 1.7, txt: "frans" }],
      ["lowtable", 5.1, 2.75, 0, { w: 0.9 }],
      ["neonw", 5, 4.84, U2, { y: 2.75, w: 2.5, h: 0.6, txt: "NATTSKIFT", c: 16727951, v: 0 }],
      ["bulbs", 3, 1, 0, { y: 3.95, w: 6.4 }],
      ["kitchen", 0.72, 4.52, U2, { w: 1.5 }],
      ["retrofridge", 1.86, 4.5, U2],
      ["plantable", 3.7, -0.75],
      ["stool", 3.1, -1.7],
      ["stool", 4.4, 0.2, 0, { c: 3107760 }],
      ["punchbag", -0.2, 0.7, 0, { h: 4 }],
      ["dart", 6.34, -3.4, -H, { y: 1.75 }]
    ],
    glow: [[5, 2.7, 3.9, 16727951, 0.75, 5.5], [3, 3.4, 0.8, 16764822, 0.4, 6]]
  },
  mack: {
    items: [
      ["screen", -6.84, 1.4, H, { y: 2.75, w: 2.4, txt: "meny" }],
      ["roller", -4.55, 2.75, H, { y: 1.03 }],
      ["magrack", -1.7, -1.28, 0, { w: 1.6 }],
      ["freezer", -3.9, 3.85, U2, { w: 1.8 }],
      ["baskets", 0.75, 3.95, 0.1],
      ["cans", 4.2, 3.6, 0.2, { v: 0.1 }],
      ["sale", 0.4, -1.47, 0, { y: 2.45, w: 0.75 }],
      ["sale", 1.6, -1.47, 0, { y: 2.45, w: 0.75, txt: "glass" }],
      ["clock", 3.1, -1.48, 0, { y: 2.9 }],
      ["dome", -2.2, 0, 0, { y: 4 }],
      ["dome", 5.8, 3.8, 0, { y: 4 }],
      ["applebarrel", -2.55, 0.1],
      ["shelving", -2.6, -4.05, 0, { w: 2.2 }],
      ["filecab", -0.4, -4],
      ["notice", -3, -1.72, U2, { y: 1.8, w: 1.6 }],
      ["pipes", -1, -4.34, 0, { y: 3.2, w: 9 }]
    ]
  },
  skrot: {
    items: [
      ["shelving", -4.55, -1.1, H, { w: 2.2 }],
      ["stove", -4.05, 2.55, 2.2, { h: 3.4 }],
      ["workbench", 4.4, 1.3, -H, { w: 2.3 }],
      ["trophy", 0.32, -3.3, 0, { y: 2.45 }],
      ["neonw", -4.8, 0.9, H, { y: 2.6, w: 2.2, h: 0.5, txt: "K\xD6PER ALLT", c: 16754746, v: 0 }],
      ["oil", 1.6, 1.4, 0, { w: 1.6 }],
      ["clock", 3.9, -3.34, 0, { y: 2.6 }],
      ["rug", 0.4, 0.75, 0, { w: 2.4, d: 1.3, c: 5913130 }],
      ["jerries", 3.6, 2.9, 0.3]
    ],
    glow: [[-4, 2.4, 1.2, 16754746, 0.5, 4.5]]
  },
  narlivs: {
    items: [
      ["bread", -2, -1.95],
      ["fruit", 0.8, -1.8, 0, { w: 2.2 }],
      ["freezer", -3.2, 5.25, U2, { w: 1.9 }],
      ["baskets", -1.35, 5.3, 0.1],
      ["cans", 2.3, 5.1, 0.15, { v: 0.6 }],
      ["jars", -5.84, 2.6, H, { y: 1.5, w: 3.2 }],
      ["sale", -4.2, -2.18, 0, { y: 2.5, w: 0.8 }],
      ["sale", 4.95, -2.18, 0, { y: 2.3, w: 0.75, txt: "glass" }],
      ["clock", 2.2, -2.18, 0, { y: 3 }],
      ["dome", -1, 0, 0, { y: 3.9 }],
      ["dome", 5.2, 5.2, 0, { y: 3.9 }],
      ["magrack", 5.6, 5, -H, { w: 1.3 }],
      ["shelving", 1.2, -5.55, 0, { w: 1.9 }],
      ["wrapped", -3.1, -5.1, 0, { v: 0.1 }],
      ["notice", -2.4, -2.42, U2, { y: 1.8, w: 1.5 }],
      ["pipes", 0, -5.84, 0, { y: 3.2, w: 9 }]
    ]
  },
  bank: {
    items: [
      ["rug", 0, 4.3, 0, { w: 2.3, d: 4.6, c: 9053232 }],
      ["writedesk", -5.7, 4.35],
      ["writedesk", 5.7, 4.35],
      ["sofa", -5.9, 6.35, U2, { w: 1.5, c: 3103304 }],
      ["sofa", 5.9, 6.35, U2, { w: 1.5, c: 3103304 }],
      ["plantbig", -1.85, 6.3],
      ["plantbig", 1.85, 6.3],
      ["bust", -10.35, 3.1, H],
      ["painting", -10.83, 4.7, H, { y: 2.9, w: 1.7, txt: "tavla1", v: 0.9 }],
      ["painting", 10.83, 4.4, -H, { y: 2.9, w: 1.6, txt: "tavla3", v: 0.9 }],
      ["painting", -9.2, -1.28, 0, { y: 3.1, w: 1.8, txt: "tavla1", v: 0.9 }],
      ["painting", -2.2, -1.28, 0, { y: 3.1, w: 1.15, txt: "tavla2", v: 0.9 }],
      ["painting", 4.9, -1.28, 0, { y: 3.1, w: 1.8, txt: "tavla3", v: 0.9 }],
      ["clock", 1.6, -1.28, 0, { y: 3.6, s: 1.7, c: 13214282 }],
      ["dome", -9.8, 0.2, 0, { y: 5.2 }],
      ["dome", 9.8, 6, 0, { y: 5.2 }],
      ["deposit", -4.3, -6.77, 0, { w: 2.1, h: 2.6 }],
      ["deposit", -8.5, -6.77, 0, { w: 1.8, h: 2.6 }],
      ["deposit", -9, -1.58, U2, { w: 2.7, h: 2.6 }],
      ["deposit", -3.4, -1.58, U2, { w: 1.8, h: 2.6 }],
      ["dome", -2.5, -6.45, 0, { y: 3.3 }],
      ["rug", 1.2, -3.9, 0, { w: 3.4, d: 2.2, c: 3103304 }],
      ["binders", -1.7, -4.6, H, { w: 2.2, c: 6174758 }],
      ["filecab", 4, -5.9, -H, { c: 6964784 }],
      ["painting", 1.2, -6.84, 0, { y: 2.7, w: 1, txt: "tavla2", v: 0.9 }],
      ["plantbig", 3.95, -2],
      ["binders", 4.72, -4.4, H, { w: 2.2, c: 6174758 }],
      ["filecab", 5.7, -6.52],
      ["copier", 10.4, -2.4, -H]
    ]
  },
  guld: {
    items: [
      ["vitrine", -4.6, -1.9, 0, { v: 0.2 }],
      ["vitrine", -3.4, -1.9, 0, { v: 0.7 }],
      ["vitrine", -2.2, -1.9],
      ["bust", 4.9, -1.75],
      ["neonw", 0, -2.17, 0, { y: 2.75, w: 3.4, h: 0.85, txt: "Guldsmeden", c: 16764778, v: 0.9 }],
      ["painting", -5.33, 1.8, H, { y: 2.4, w: 1.5, txt: "tavla1", v: 0.9 }],
      ["painting", 5.33, 1.8, -H, { y: 2.4, w: 1.5, txt: "tavla3", v: 0.9 }],
      ["armchair", -4.6, 4.85, 2.4, { c: 5907256 }],
      ["clock", 3.1, -2.18, 0, { y: 3, s: 1.2, c: 13214282 }],
      ["dome", 5, 5.2, 0, { y: 3.9 }],
      ["dome", -5, -1.8, 0, { y: 3.9 }],
      ["binders", 1.3, -5.35, 0, { w: 1.7 }],
      ["filecab", -2.6, -5.25],
      ["notice", -2.4, -2.42, U2, { y: 1.8, w: 1.4 }]
    ],
    glow: [[0, 2.7, -1.5, 16764778, 0.45, 4.5]]
  },
  klubb: {
    items: [
      ["truss", -2.6, 1.2, 0, { y: 5, w: 7, d: 6, h: 0.75 }],
      ["hightable", 2.7, 6.2, 0, { v: 0.9 }],
      ["hightable", 2.5, -1.6, 0, { v: 0.1 }],
      ["hightable", 2.8, 2.2, 0, { v: 0.7 }],
      ["clubposter", -3, 9.84, U2, { y: 2 }],
      ["clubposter", -4.6, 9.84, U2, { y: 2 }],
      ["clubposter", 3, 9.84, U2, { y: 2 }],
      ["clubposter", 4.6, 9.84, U2, { y: 2 }],
      ["neonw", -7.84, 1.4, H, { y: 2.55, w: 3.8, h: 0.85, txt: "Vi ses i natten", c: 4186367, v: 0.9 }],
      ["rug", -5.9, 8.2, 0, { w: 2.8, d: 2.8, c: 3807818 }],
      ["sofa", -7.35, 8.2, H, { w: 2.5, c: 8003418 }],
      ["lowtable", -5.7, 8.2, H, { w: 1.2 }],
      ["armchair", -4.4, 8.2, -H, { c: 5906298 }],
      ["dome", 7.4, 9.4, 0, { y: 5 }],
      ["dome", -7.4, -4.4, 0, { y: 5 }],
      ["neonw", -5.4, -4.84, 0, { y: 2.85, w: 1.3, h: 0.62, txt: "BILJARD", c: 6029199, v: 0 }],
      ["dart", -4.9, -9.83, 0, { y: 1.75 }],
      ["clubposter", -7.83, -7.4, H, { y: 2 }],
      ["clubposter", -6.6, -9.83, 0, { y: 2 }],
      ["stool", -2.5, -9.3],
      ["stool", -2.4, -5.7],
      ["rug", 3.2, -7.2, 0, { w: 3.6, d: 2.4, txt: "frans" }],
      ["filecab", 1.5, -9.5],
      ["screen", -1.48, -7, H, { y: 2.1, w: 1.8, txt: "kamera" }],
      ["shelving", 7.5, -9, -H, { w: 1.7 }],
      ["clubposter", 1.6, -5.12, U2, { y: 2 }]
    ]
  },
  lager: {
    items: [
      ["wrapped", -15.1, 4.4, 0.05, { v: 0.7 }],
      ["wrapped", -15.1, 5.9, -0.04, { v: 0.2 }],
      ["wrapped", 15.2, -2.9, 0.03, { v: 0.8 }],
      ["wrapped", 15.2, -1.5, -0.05, { v: 0.3 }],
      ["drums", 15.2, 4.6, 0.05, { v: 0.1 }],
      ["drums", 15.2, 6.1, 0, { v: 0.8 }],
      ["wrapped", -7, 10.1, 0, { v: 0.6 }],
      ["wrapped", -5.6, 10.1, 0.06, { v: 0.1 }],
      ["drums", 0.1, 10.1, 0.04, { v: 0.5 }],
      ["wrapped", 7.8, 10.1, 0, { v: 0.3 }],
      ["jack", 9.6, 6, -0.6],
      ["jack", -8.6, 6.6, 1.2],
      ["notice", -3.7, 10.83, U2, { y: 1.95, w: 1.7 }],
      ["fusebox", 15.83, -3.7, -H, { y: 1.7 }],
      ["pipes", -4, -10.83, 0, { y: 6.1, w: 20 }],
      ["workbench", -9, -10.4, 0, { w: 3 }],
      ["toolcab", -11.4, -10.5],
      ["techcrate", -12.3, -8.5, 0.15],
      ["techcrate", -10.8, -8.3, -0.2],
      ["shelving", -6, -10.55, 0, { w: 2.2 }],
      ["shelving", -3.4, -10.55, 0, { w: 2.2 }],
      ["drums", -0.8, -10.1, 0, { v: 0.3 }],
      ["worklight", 5.4, 7.6, 2.4],
      ["clock", 0.1, 10.83, U2, { y: 4.2, s: 2.4 }],
      ["oil", 6, 6.2, 0, { w: 2 }],
      ["cooler", 7.7, -5.2, -H],
      ["binders", 8.32, -8.4, H, { w: 2.4 }],
      ["filecab", 10.3, -10.5],
      ["screen", 15.83, -8.6, -H, { y: 2.1, w: 1.8, txt: "kamera" }],
      ["notice", 13.4, -4.62, U2, { y: 1.9, w: 1.7 }],
      ["rug", 13, -7.9, 0, { w: 3.2, d: 2, c: 3820090 }]
    ]
  },
  "handel-bjorkby": { items: [...HANDEL, ["trophy", -4.32, 2.1, H, { y: 2.2 }]], glow: [[3.4, 0.6, 0.2, 16747066, 0.5, 4]] },
  "handel-tallmo": { items: [...HANDEL.filter((q) => q[0] !== "painting"), ["painting", 4.33, 2.2, -H, { y: 2, w: 0.85, txt: "tavla4", v: 0.1 }], ["trophy", -4.32, 2.1, H, { y: 2.2 }], ["clothes", -1.7, 2.95, U2, { w: 1.7 }]], glow: [[3.4, 0.6, 0.2, 16747066, 0.5, 4]] },
  "handel-ostervik": { items: [...HANDEL, ["rods", -4.34, 2, H]], glow: [[3.4, 0.6, 0.2, 16747066, 0.5, 4]] },
  "handel-strandnas": { items: [...HANDEL, ["rods", -4.34, 2, H], ["clothes", -1.7, 2.95, U2, { w: 1.7 }]], glow: [[3.4, 0.6, 0.2, 16747066, 0.5, 4]] }
};
function furnish(m) {
  let id = 9e5;
  const put = (s, R3) => {
    const c = Math.cos(s.yaw), n3 = Math.sin(s.yaw), at = (x, z) => [s.x + x * c + z * n3, s.z - x * n3 + z * c];
    for (const [t, lx, lz, r = 0, o2 = {}] of R3.items) {
      const [x, z] = at(lx, lz);
      m.props.push({ id: id++, t, r: s.yaw + r, s: 1, v: hash2(id, 77), ...o2, x, z, y: s.y + (o2.y ?? 0) });
    }
    for (const [lx, y, lz, col, i, r] of R3.glow ?? []) {
      const [x, z] = at(lx, lz);
      m.lights.push({ x, y: s.y + y, z, c: col, i, r, k: "always" });
    }
  };
  for (const s of m.shells) {
    const R3 = ROOMS[s.key] ?? ROOMS[s.kind];
    if (R3) put(s, R3);
  }
}

// src/shared/world/takmatt.ts
var AVSATS = 3.9;
var VANING = 3.15;
var TRAPP_L = 6.2;
var TRAPP_D = 1.92;
function avsatser(h) {
  const ut3 = [];
  for (let y = AVSATS; y < h - 0.8; y += VANING) ut3.push(y);
  ut3.push(h);
  return ut3;
}
var linY = (l, s) => {
  const t = Math.min(1, Math.max(0, s / l.L));
  return l.ay + (l.by - l.ay) * t - Math.sin(t * Math.PI) * l.hang;
};
var LIN_FOT = 2.36;
var LIN_PA = 0.95;
var LIN_AV = 1.15;
var LIN_GREPP = 2.03;

// src/shared/data/props.ts
var B = (x, z, y0, y1, hx, hz, m, f) => ["b", x, z, y0, y1, hx, hz, m, f];
var C2 = (x, z, y0, y1, r, m, f) => ["c", x, z, y0, y1, r, m, f];
var MESH = F_MOVE;
var LOW = F_MOVE | F_SHOT;
var M2 = (x, z, y0, y1, hx, hz, f) => [B(x, z, y0, y1, hx, hz, "metal", f), B(-x, z, y0, y1, hx, hz, "metal", f)];
var FERRY = [
  B(0, -4, -2, 1.62, 3.42, 11, "metal"),
  B(0, 8.5, -2, 1.62, 3.1, 1.5, "metal"),
  B(0, 11, -2, 1.62, 2.45, 1, "metal"),
  B(0, 12.8, -2, 1.62, 1.75, 0.8, "metal"),
  B(0, 14.1, -2, 1.62, 0.95, 0.5, "metal"),
  B(3.66, -4, -2, 1.15, 0.26, 11, "metal"),
  B(4.25, -8.1, 1.1, 1.66, 1.2, 0.58, "metal"),
  B(3.32, -11.9, 1.62, 2.74, 0.05, 3, "metal", MESH),
  B(3.32, -1.05, 1.62, 2.74, 0.05, 6.3, "metal", MESH),
  B(-3.32, -4.85, 1.62, 2.74, 0.05, 10.1, "metal", MESH),
  B(0, -14.92, 1.62, 2.74, 3.3, 0.05, "metal", MESH),
  ...M2(3.25, 6.7, 1.62, 2.9, 0.08, 1.5),
  ...M2(2.94, 9.1, 1.62, 3.1, 0.08, 1),
  ...M2(2.4, 11, 1.62, 3.2, 0.12, 1),
  ...M2(1.75, 12.7, 1.62, 3.3, 0.12, 0.8),
  B(0, 13.6, 1.62, 3.5, 1.7, 0.1, "metal"),
  B(0, 0.3, 1.62, 4.1, 2.44, 6.5, "metal"),
  B(0, 7.7, 1.62, 4.1, 2, 0.9, "metal"),
  B(0, 8.75, 1.62, 4.1, 1.3, 0.26, "metal"),
  B(0, -0.6, 4.1, 4.25, 3.36, 8.6, "wood"),
  B(0, 8.7, 4.1, 4.25, 2.4, 0.8, "wood"),
  ["r", -2.2, -11.1, 1.62, 4.25, 0.46, 1.9, 0, "metal"],
  ...M2(3.25, -1.25, 4.25, 5.27, 0.05, 7.75, MESH),
  B(0.8, -9.05, 4.25, 5.27, 2.45, 0.05, "metal", MESH),
  B(-2.98, -9.05, 4.25, 5.27, 0.27, 0.05, "metal", MESH),
  B(0, 9.02, 4.25, 5.27, 1.7, 0.05, "metal", MESH),
  ...M2(3.05, 7.1, 4.25, 5.27, 0.05, 0.7, MESH),
  ...M2(2.3, 8.3, 4.25, 5.27, 0.6, 0.3, MESH),
  B(0, 2.5, 4.25, 6.7, 1.9, 3.1, "metal"),
  B(0, 6.1, 4.25, 6.7, 1.1, 0.5, "metal"),
  B(0, -4.2, 4.25, 5.35, 0.95, 1.8, "metal"),
  B(0, -4.3, 5.35, 8.4, 0.74, 1.1, "metal"),
  ...M2(1.25, -1.15, 4.25, 5.4, 0.18, 0.18, LOW),
  ...M2(2.95, 3, 4.25, 4.7, 0.25, 1, LOW),
  B(0.9, -7.3, 4.25, 4.7, 0.95, 0.25, "wood", LOW),
  B(2.95, -11.4, 1.62, 2.07, 0.25, 0.95, "wood", LOW),
  B(0.2, -14.45, 1.62, 2.07, 0.95, 0.25, "wood", LOW),
  B(0, 11, 1.62, 2.35, 0.85, 0.35, "metal"),
  B(0, 9.75, 1.62, 1.94, 0.65, 0.55, "wood"),
  ...M2(2.6, -14.1, 1.62, 1.95, 0.3, 0.12, LOW),
  ...M2(1.5, 11.9, 1.62, 1.95, 0.3, 0.12, LOW)
];
var LASTRUM = [[-2.48, -6.2, 3], [0, -6.2, 2], [2.48, -6.2, 3], [-2.48, 0.2, 2], [0, 0.2, 3], [2.48, 0.2, 1], [-2.48, 6.6, 1], [0, 6.6, 2], [2.48, 6.6, 2], [-1.24, 14.3, 1], [1.24, 14.3, 2]];
var FREIGHT = [
  B(0, -5, -2, 2.15, 4.75, 17, "metal"),
  B(0, 13.5, -2, 2.15, 4.3, 1.5, "metal"),
  B(0, 16.25, -2, 2.15, 3.7, 1.25, "metal"),
  B(0, 18.5, -2, 2.15, 2.9, 1, "metal"),
  B(0, 20.2, -2, 2.15, 1.9, 0.7, "metal"),
  B(5, -5, -2, 1.15, 0.24, 17, "metal"),
  ["r", 6.2, -11.5, 1.5, 2.15, 0.6, 1.7, -Math.PI / 2, "metal"],
  B(4.62, -17.07, 2.15, 3.3, 0.05, 4.88, "metal", MESH),
  B(4.74, 0.62, 2.15, 3.3, 0.05, 11.43, "metal", MESH),
  B(-4.7, -5, 2.15, 3.3, 0.05, 17, "metal", MESH),
  B(0, -21.9, 2.15, 3.3, 4.5, 0.05, "metal", MESH),
  ...M2(4.36, 13.25, 2.15, 3.7, 0.1, 1.3),
  ...M2(3.86, 15.75, 2.15, 3.9, 0.1, 1.25),
  ...M2(3.16, 18, 2.15, 4.2, 0.1, 1.05),
  ...M2(2.3, 19.8, 2.15, 4.4, 0.1, 0.8),
  B(0, 20.6, 2.15, 4.6, 2.2, 0.1, "metal"),
  B(0, -17.1, 2.15, 5, 3.7, 3.5, "metal"),
  B(0, -17.25, 5, 7.75, 3.3, 2.95, "metal"),
  B(0, -16.2, 7.75, 10.26, 3.1, 2.3, "metal"),
  B(0, -19.5, 7.6, 11.2, 0.9, 0.8, "metal"),
  ...LASTRUM.map(([x, z, n3]) => B(x, z, 2.15, 2.5 + n3 * 2.6, 1.23, 3.03, "metal")),
  C2(0, 10.8, 2.15, 12, 0.72, "metal"),
  B(0, 17.8, 2.15, 2.9, 1.2, 0.35, "metal"),
  C2(0, 19.95, 2.15, 7.5, 0.16, "metal", LOW),
  ...M2(2.3, 16.9, 2.15, 2.5, 0.3, 0.12, LOW)
];
var GANTRY = [
  ...[-6.5, 6.5].flatMap((z) => [...M2(7, z, 0, 15, 0.45, 0.45), ...M2(7, z, 0, 1.3, 1.45, 0.32)]),
  B(-7.68, -6.5, 2.6, 5, 0.2, 1.1, "metal"),
  ["r", -3.24, 6.35, 0, 1.85, 0.47, 1.163, Math.PI / 2, "metal"],
  ["r", -0.91, 6.35, 1.85, 3.7, 0.47, 1.163, Math.PI / 2, "metal"],
  B(0.65, 6.35, 3.5, 3.7, 0.43, 0.5, "metal"),
  C2(0.65, 6.35, 0, 3.5, 0.13, "metal"),
  ["r", 3.375, 6.35, 3.7, 7.4, 0.47, 2.33, Math.PI / 2, "metal"],
  ...[5.86, 6.84].flatMap((z) => [0, 1, 2, 3].flatMap((i) => [B(-3.82 + i * 1.163, z, 0.925 * i, 0.925 * i + 1.9, 0.58, 0.035, "metal", MESH), B(1.63 + i * 1.163, z, 3.7 + 0.925 * i, 3.7 + 0.925 * i + 1.9, 0.59, 0.035, "metal", MESH)])),
  B(6.1, 5.9, 7.2, 7.4, 0.42, 1, "metal"),
  B(7, 0, 6.5, 7.4, 0.7, 6.05, "metal"),
  B(8.45, -3.5, 7.2, 7.4, 0.76, 1.5, "metal"),
  B(-7, 0, 6.5, 7.34, 0.4, 6.05, "metal"),
  B(5.69, 5.4, 7.4, 8.45, 0.04, 0.45, "metal", MESH),
  B(6.02, 4.94, 7.4, 8.45, 0.34, 0.04, "metal", MESH),
  B(6.32, -0.55, 7.4, 8.45, 0.04, 5.5, "metal", MESH),
  B(6.1, 6.88, 7.4, 8.45, 0.45, 0.04, "metal", MESH),
  B(7.69, 2, 7.4, 8.45, 0.04, 4, "metal", MESH),
  B(7.69, -5.5, 7.4, 8.45, 0.04, 0.5, "metal", MESH),
  B(8.45, -1.97, 7.4, 8.45, 0.76, 0.04, "metal", MESH),
  B(8.45, -5.03, 7.4, 8.45, 0.76, 0.04, "metal", MESH),
  B(9.18, -3.5, 7.4, 8.45, 0.04, 1.5, "metal", MESH)
];
var RACKE = 1.05;
var racke = (x, z, y0, y1, L) => Math.abs(y1 - y0) < 0.02 ? B(x, z, y0, y0 + RACKE, 0.03, L / 2, "metal", MESH) : ["r", x, z, y0 + RACKE, y1 + RACKE, 0.03, L / 2, 0, "metal", RACKE, MESH];
var TAKBRO = (p) => {
  const w2 = p.w ?? 1, L = p.d ?? 4, h = p.h ?? 0, c = p.c ?? 0, tj = p.txt === "fackverk" ? 0.16 : 0.09, m = p.txt === "plank" ? "wood" : "metal", o2 = [Math.abs(h) < 0.02 ? B(0, 0, -tj, 0, w2 / 2, L / 2, m) : ["r", 0, 0, 0, h, w2 / 2, L / 2, 0, m, tj]];
  for (const [bit2, x] of [[1, -1], [2, 1]]) if (c & bit2) o2.push(racke(x * w2 / 2, 0, 0, h, L));
  if (c & 4) o2.push(B(0, -L / 2, 0, RACKE, w2 / 2, 0.03, "metal", MESH));
  if (c & 8) o2.push(B(0, L / 2, h, h + RACKE, w2 / 2, 0.03, "metal", MESH));
  return o2;
};
var BRANDTRAPPA = (p) => {
  const H4 = p.h ?? 10, s = p.c ?? 1, L = TRAPP_L / 2, a = 1.02, K = L - a, D7 = TRAPP_D, m = D7 / 2, o2 = [], Y = avsatser(H4);
  let y0 = 0;
  for (const [i, y] of Y.entries()) {
    const sist = i === Y.length - 1;
    o2.push(["r", 0, (m + D7) / 2, y0, y, m / 2, K, s * Math.PI / 2, "metal", 0.1]);
    for (const q of [m + 0.03, D7]) o2.push(["r", 0, q, y0 + RACKE, y + RACKE, 0.03, K, s * Math.PI / 2, "metal", RACKE, MESH]);
    o2.push(B(s * (K + a / 2), m, y - 0.1, y, a / 2, m, "metal"), B(0, m / 2, y - 0.1, y, K, m / 2, "metal"), B(-s * (K + a / 2), sist ? m / 2 : m, y - 0.1, y, a / 2, sist ? m / 2 : m, "metal"));
    o2.push(B(s * L, m, y, y + RACKE, 0.03, m, "metal", MESH), B(s * (K + a / 2), D7, y, y + RACKE, a / 2, 0.03, "metal", MESH), B(-s * L, sist ? m / 2 : m, y, y + RACKE, 0.03, sist ? m / 2 : m, "metal", MESH), B(-s * (K + a / 2), sist ? m : D7, y, y + RACKE, a / 2, 0.03, "metal", MESH), B(0, m - 0.03, y, y + RACKE, K, 0.03, "metal", MESH));
    y0 = y;
  }
  for (const x of [-L + 0.05, L - 0.05]) o2.push(B(x, D7 - 0.05, 0, Y[Y.length - 1], 0.05, 0.05, "metal", LOW));
  return o2;
};
var PROP_COL = {
  brandstege: (p) => [B(0, 0, 0, p.h ?? 4, 0.3, 0.05, "metal", F_LADDER)],
  brandtrappa: BRANDTRAPPA,
  takbro: TAKBRO,
  linmast: (p) => [C2(0, 0, 0, p.h ?? 2.9, 0.08, "metal", LOW)],
  /* uppe på taken */
  takhuv: (p) => [B(0, 0, 0, (p.h ?? 2.5) + 0.12, (p.w ?? 2.4) / 2, (p.d ?? 2.8) / 2, "stone")],
  takflakt: [B(0, 0, 0, 1.3, 0.96, 0.55, "metal"), B(1.35, 0.03, 0, 0.6, 0.22, 0.28, "metal", LOW)],
  takror: [C2(-0.42, 0.02, 0, 1.05, 0.15, "metal", LOW), C2(0.02, -0.14, 0, 1.55, 0.13, "metal", LOW), C2(0.42, 0.08, 0, 0.95, 0.18, "metal", LOW)],
  takantenn: [C2(0, 0, 0, 3, 0.1, "metal", LOW), C2(0, 0, 0, 0.45, 0.4, "metal", LOW)],
  duvslag: [B(0, 0, 0.42, 1.95, 1.2, 0.76, "wood"), B(0, 0, 0, 0.42, 1.05, 0.66, "wood", LOW)],
  vattentank: [C2(0, 0, 1.5, 3.8, 1.24, "wood"), C2(0, 0, 3.8, 4.3, 0.7, "metal"), B(0.82, 0.82, 0, 1.5, 0.07, 0.07, "metal"), B(-0.82, 0.82, 0, 1.5, 0.07, 0.07, "metal"), B(0.82, -0.82, 0, 1.5, 0.07, 0.07, "metal"), B(-0.82, -0.82, 0, 1.5, 0.07, 0.07, "metal")],
  solpanel: (p) => [B(0, 0, 0, 0.55, (p.w ?? 4.2) / 2, 0.5, "glass")],
  larmskap: (p) => [B(0, 0, -(p.h ?? 0), 1.33, 0.4, 0.25, "metal")],
  filmduk: (p) => {
    const w2 = p.w ?? 6.8, h = p.h ?? 3.83;
    return [B(0, 0, 0.76, 0.96 + h, w2 / 2 + 0.18, 0.07, "cloth"), ...[1, -1].flatMap((s) => [B(s * (w2 / 2 + 0.12), 0, 0, 0.8, 0.08, 0.08, "metal"), B(s * (w2 / 2 + 0.12), -1.1, 0, 0.34, 0.24, 0.3, "stone")])];
  },
  filmprojektor: [B(0, 0, 0, 0.92, 0.55, 0.3, "wood", LOW)],
  takbar: (p) => {
    const w2 = (p.w ?? 4) / 2;
    return [B(0, 0.64, 0, 1.1, w2 + 0.06, 0.36, "wood"), B(0, -0.82, 0, 2.2, w2, 0.22, "wood"), B(0, 0, 2.56, 2.74, w2 + 0.35, 1.25, "metal"), ...[1, -1].flatMap((s) => [B(s * w2, 0.95, 1.1, 2.6, 0.05, 0.05, "wood"), B(s * w2, -0.95, 0, 2.6, 0.05, 0.05, "wood")])];
  },
  tralldack: (p) => [B(0, 0, 0, 0.072, (p.w ?? 5) / 2, (p.d ?? 5) / 2, "wood")],
  takkoja: [B(0, -0.98, 0, 1.3, 1.3, 0.09, "wood"), B(-1.26, -0.32, 0, 1.3, 0.09, 0.62, "wood"), B(1.26, -0.32, 0, 1.3, 0.09, 0.62, "wood"), B(0, -0.08, 1.42, 1.56, 1.45, 1.1, "cloth"), B(-0.16, -0.42, 0, 0.18, 0.95, 0.43, "cloth", LOW)],
  helipad: [],
  lanternin: (p) => [B(0, 0, 0, 0.42, (p.w ?? 2.6) / 2, 0.75, "stone"), B(0, 0, 0.42, 0.72, (p.w ?? 2.6) / 2, 0.4, "glass")],
  freighter: FREIGHT,
  airpump: [B(0, 0, 0, 1.4, 0.25, 0.2, "metal")],
  antenna: [C2(0, 0, 0, 9, 0.1, "metal", LOW)],
  atm: [B(0, 0, 0, 1.7, 0.4, 0.3, "metal")],
  barcounter: (p) => [B(0, 0, 0, 1.12, (p.w ?? 6) / 2, 0.38, "wood")],
  barrel: [C2(0, 0, 0, 0.92, 0.31, "metal")],
  barrelfire: [C2(0, 0, 0, 0.92, 0.3, "metal")],
  barrier: (p) => [B(0, 0, 0, 1.1, (p.w ?? 2) / 2, 0.08, "metal", LOW)],
  barshelf: (p) => [B(0, 0, 0, 2.6, (p.w ?? 6) / 2, 0.18, "wood")],
  bed: [B(0, 0, 0, 0.5, 0.65, 1.02, "cloth")],
  bench: [B(0, 0, 0, 0.46, 0.88, 0.26, "wood", LOW), B(0, -0.26, 0.4, 0.92, 0.88, 0.05, "wood", LOW)],
  bikerack: [B(0, 0.1, 0, 0.8, 1.35, 0.14, "metal", LOW)],
  billboard: [C2(-2.4, 0, 0, 7.4, 0.12, "metal", LOW), C2(2.4, 0, 0, 7.4, 0.12, "metal", LOW), B(0, 0, 3.2, 7.2, 3.15, 0.15, "metal")],
  bitt: [C2(0, 0, 0, 0.6, 0.23, "metal", LOW)],
  bollard: [C2(0, 0, 0, 0.85, 0.14, "metal", LOW)],
  booth: [B(0, -0.3, 0, 0.45, 1, 0.3, "cloth", LOW), B(0, -0.56, 0.4, 1.15, 1, 0.1, "cloth", LOW), C2(0, 0.45, 0, 0.72, 0.38, "wood", LOW)],
  box: [B(0, 0, 0, 0.5, 0.3, 0.25, "wood", LOW)],
  boxcar: [B(0, 0, 0.3, 3.77, 1.48, 5.5, "metal")],
  bunk: [B(0, 0, 0.3, 0.55, 0.44, 0.98, "cloth", LOW), B(0, 0, 1.35, 1.55, 0.44, 0.98, "cloth", LOW)],
  buoys: [C2(0, 0, 0, 0.7, 0.5, "wood", LOW)],
  busstop: [B(0, -0.66, 0, 2.6, 1.75, 0.06, "glass", F_MOVE | F_SHOT), B(-1.7, -0.15, 0, 2.6, 0.05, 0.5, "glass", F_MOVE | F_SHOT), B(0, -0.35, 0, 0.45, 1.2, 0.2, "wood", LOW), B(0, -0.1, 2.6, 2.85, 1.9, 0.75, "metal")],
  cabinet: [B(0, 0, 0, 1.2, 0.53, 0.25, "metal")],
  cafetable: [C2(0, 0, 0, 0.74, 0.38, "metal", LOW)],
  candy: [B(0, 0, 0, 1.2, 0.4, 0.28, "metal")],
  canopy: (p) => {
    const w2 = p.w ?? 12, d = p.d ?? 7, h = p.h ?? 5;
    const o2 = [B(0, 0, h, h + 0.7, w2 / 2, d / 2, "metal")];
    for (const x of [-w2 * 0.3125, w2 * 0.3125]) o2.push(C2(x, 0, 0, h, 0.24, "metal"), B(x, 0.2, 0, 0.17, 0.72, 3.3, "stone"), B(x, 1.15, 0, 1, 0.21, 0.21, "metal", LOW), B(x, -2.95, 0, 0.94, 0.44, 0.05, "metal", MESH), B(x, 3.35, 0, 0.94, 0.44, 0.05, "metal", MESH));
    return o2;
  },
  carlift: [B(-1.5, 0, 0, 2.7, 0.15, 0.18, "metal"), B(1.5, 0, 0, 2.7, 0.15, 0.18, "metal")],
  caseboard: [B(0, 0, 0.8, 2.4, 1.5, 0.05, "wood")],
  cashreg: [],
  cellbord: [C2(0, 0, 0, 0.78, 0.36, "metal", LOW), C2(-0.62, 0, 0, 0.46, 0.15, "metal", LOW), C2(0.62, 0, 0, 0.46, 0.15, "metal", LOW)],
  cashtrolley: [B(0, 0, 0, 1.05, 0.55, 0.33, "metal", LOW)],
  chair: [C2(0, 0, 0, 0.5, 0.24, "cloth", LOW)],
  coffee: [B(0, 0, 0, 1.45, 0.35, 0.25, "metal")],
  column: (p) => [C2(0, 0, 0, p.h ?? 5, 0.36, "stone")],
  cone: [],
  container: [B(0, 0, 0, 2.59, 3.05, 1.22, "metal")],
  corr: (p) => [B(0, 0, 0, p.h ?? 2.6, (p.w ?? 6) / 2, 0.06, "metal")],
  couch: [B(0, 0, 0, 0.45, 1, 0.42, "cloth", LOW), B(0, -0.32, 0.4, 0.9, 1, 0.13, "cloth", LOW)],
  counter: (p) => [B(0, 0, 0, 1.04, (p.w ?? 3) / 2, 0.35, "wood")],
  crate: [B(0, 0, 0, 0.99, 0.5, 0.5, "wood")],
  dancefloor: [],
  desk: [B(0, 0, 0, 0.77, 0.75, 0.38, "wood", LOW)],
  discoball: [],
  dish: [C2(0, 0, 0, 2.2, 0.35, "metal")],
  display: [B(0, 0, 0, 1.15, 0.97, 0.37, "glass", LOW)],
  djbooth: [B(0, 0, 0, 1.12, 1.5, 0.4, "metal")],
  dumpster: [B(0, 0, 0, 1.3, 0.67, 0.95, "metal", F_SOLID | F_MJUK)],
  evcrate: [B(0, 0, 0, 0.7, 0.6, 0.4, "metal", LOW)],
  evshelf: (p) => [B(0, 0, 0, 2.1, (p.w ?? 3) / 2, 0.28, "metal")],
  fence: (p) => [B(0, 0, 0, p.h ?? 2, (p.w ?? 6) / 2, 0.05, "metal", MESH)],
  ferry: FERRY,
  firestairs: [],
  fishboat: [B(0, 0, -1, 0.8, 1.2, 3.3, "wood"), B(0, -0.9, 0.8, 2.6, 0.8, 0.9, "wood")],
  fishbox: [B(0, 0, 0, 0.41, 0.4, 0.25, "wood", LOW)],
  flag: [],
  flagpole: [C2(0, 0, 0, 8, 0.1, "metal", LOW)],
  foodtruck: [B(0, 0.1, 0.3, 2.6, 1.05, 2.7, "metal")],
  forklift: [B(0, -0.3, 0, 2.2, 0.58, 0.85, "metal")],
  fountain: [C2(0, 0, 0, 0.55, 2.36, "stone", LOW), C2(0, 0, 0.5, 2.1, 0.4, "stone")],
  fridge: (p) => [B(0, 0, 0, 2.2, (p.w ?? 2) / 2, 0.38, "glass")],
  gantry: (p) => {
    const w2 = (p.w ?? 16) / 2;
    return [B(-w2, 0, 0, 7.4, 0.35, 0.35, "metal"), B(w2, 0, 0, 7.4, 0.35, 0.35, "metal")];
  },
  gantrycrane: GANTRY,
  goldrack: [B(0, 0, 0, 1.2, 0.81, 0.3, "metal")],
  graffiti: [],
  ac: [],
  graves: [B(0, 0, 0, 0.9, 1.3, 4.4, "stone", 0)],
  gunrack: [B(-0.15, 0, 0, 2, 1.1, 0.16, "metal")],
  hay: [C2(0, 0.28, 0, 1, 0.56, "grass")],
  hoop: [C2(0, -0.4, 0, 3.6, 0.09, "metal", LOW)],
  hydrant: [C2(0, 0, 0, 0.8, 0.2, "metal", LOW)],
  kiosk: [B(0, 0, 0, 2.7, 1.45, 1.15, "wood")],
  lamp: [C2(0, 0, 0, 6, 0.12, "metal", LOW)],
  lamp_park: [C2(0, 0, 0, 3.6, 0.1, "metal", LOW)],
  lamp_village: [C2(0, 0, 0, 4.2, 0.1, "wood", LOW)],
  laundry: [C2(-1.5, 0, 0, 1.9, 0.07, "wood", LOW), C2(1.5, 0, 0, 1.9, 0.07, "wood", LOW)],
  lighthouse: [C2(0, 0, -3, 1.2, 5.2, "stone"), C2(0, 0, -3, 0.55, 6.1, "stone"), C2(-6.6, 1.2, -3, 1.05, 4.1, "stone"), C2(-6.6, 1.2, -3, 0.45, 4.7, "stone"), C2(5.6, -3.6, -3, 0.38, 1.6, "stone"), C2(3.4, 5.6, -3, 0.52, 1.9, "stone"), C2(0, 0, 1, 16.3, 2.45, "stone"), B(0, 2.72, 1, 1.38, 0.85, 0.65, "stone"), B(0, 2.6, 1, 1.75, 0.75, 0.42, "stone"), B(-6.4, 1.1, 0.9, 1.3, 2.5, 1.95, "stone"), B(-6.4, 1.1, 1.3, 4.2, 2.35, 1.8, "wood"), B(-4.2, -5.7, 0.3, 0.51, 0.75, 2.2, "wood")],
  lockers: (p) => [B(0, 0, 0, 1.95, (p.w ?? 2) / 2, 0.26, "metal")],
  valvhylla: (p) => [B(0, 0, 0, 1.95, (p.w ?? 1.2) / 2, 0.26, "metal")],
  loco: [B(0, 0, 0.24, 4, 1.47, 6.1, "metal")],
  logs: [B(0, 0, 0, 1.2, 1.5, 3, "wood")],
  magnetcrane: [B(0, -0.4, 0, 2.7, 1.55, 2.3, "metal"), B(0, -2.5, 0.9, 2.6, 1.3, 0.5, "metal")],
  mailboxes: [B(0, 0, 0, 1.4, 1, 0.18, "metal")],
  mast: [C2(0, 0, 0, 9.8, 0.24, "metal", LOW)],
  maypole: [C2(0, 0, 0, 8, 0.14, "wood", LOW)],
  mezz: (p) => {
    const w2 = p.w, d = p.d, h = p.h;
    const o2 = [B(0, 0, h - 0.18, h, w2 / 2, d / 2, "metal"), B(-1.3, d / 2 - 0.05, h, h + 1.05, w2 / 2 - 1.3, 0.04, "metal", MESH)];
    for (let x = -w2 / 2 + 0.2; x <= w2 / 2; x += 3.6) o2.push(B(x, d / 2 - 0.15, 0, h, 0.08, 0.08, "metal", LOW));
    return o2;
  },
  netrack: [B(0, 0, 0, 2, 2.3, 0.08, "cloth", MESH)],
  newsbox: [B(0, 0, 0, 1.07, 0.25, 0.2, "metal")],
  pallet: [B(0, 0, 0, 0.14, 0.6, 0.6, "wood", LOW)],
  parkdeck: (p) => {
    const w2 = p.w, d = p.d, h = p.h, z1 = d / 2, zs = -d / 2 + 8;
    const o2 = [B(0, (zs + z1) / 2, h - 0.3, h, w2 / 2, (z1 - zs) / 2, "stone"), ["r", -w2 / 2 + 3.2, -d / 2 + 4, 0, h, 2.9, 4, 0, "stone"]];
    for (const x of [-w2 / 2 + 0.1, w2 / 2 - 0.1]) o2.push(B(x, (zs + z1) / 2, h, h + 0.95, 0.1, (z1 - zs) / 2, "stone"));
    o2.push(B(0, z1 - 0.1, h, h + 0.95, w2 / 2, 0.1, "stone"), B(3, zs + 0.1, h, h + 0.95, w2 / 2 - 3, 0.1, "stone"));
    for (let z = zs + 1; z <= z1; z += 7.5) for (const x of [-w2 / 2 + 0.6, 0, w2 / 2 - 0.6]) o2.push(B(x, z, 0, h - 0.3, 0.22, 0.22, "stone"));
    return o2;
  },
  parkmeter: [C2(0, 0, 0, 1.5, 0.1, "metal", LOW)],
  pavilion: [C2(0, 0, 0, 0.35, 3.4, "wood"), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => C2(Math.sin(i / 8 * 6.283) * 3.05, Math.cos(i / 8 * 6.283) * 3.05, 0.3, 3, 0.09, "wood", LOW))],
  pier: (p) => [B(0, 0, -0.25, 0.02, (p.w ?? 4) / 2, (p.d ?? 20) / 2, "wood")],
  plant: [C2(0, 0, 0, 0.42, 0.24, "stone", LOW)],
  planter: [B(0, 0, 0, 0.55, 0.75, 0.3, "wood", LOW)],
  pole: [C2(0, 0, 0, 8.8, 0.15, "wood", LOW)],
  pool: [B(0, 0, 0, 0.92, 1.25, 0.7, "wood", LOW)],
  propplane: [B(0, -0.3, 0, 1.9, 0.75, 3.2, "metal"), B(0, 0.5, 1.5, 1.9, 5.2, 0.8, "metal")],
  pump: [B(0, 0, 0, 1.95, 0.45, 0.32, "metal")],
  rack: (p) => {
    const n3 = p.h ?? 3, w2 = (p.w ?? 3.6) / 2;
    return [B(0, 0, 0, n3 * 1.55 + 0.3, w2 + 0.05, 0.53, "wood")];
  },
  radiotower: [...[-1, 1].flatMap((x) => [C2(x, -0.6, 0, 6, 0.1, "metal", LOW), C2(x, 0.9, 0, 6, 0.1, "metal", LOW)]), B(3.4, 0, 0, 2.2, 0.8, 0.8, "metal")],
  rails: [],
  reception: (p) => [B(0, 0, 0, 1.15, (p.w ?? 5) / 2, 0.42, "wood")],
  roadwork: [],
  ropes: [],
  rowboat: [B(0, 0, -0.1, 0.4, 0.62, 1.75, "wood", LOW)],
  runway: [],
  rwlight: [],
  safe: [B(0, 0, 0, 0.95, 0.38, 0.33, "metal")],
  sandbox: [],
  scale: [],
  scrapheap: [C2(0, 0, 0, 1, 2.6, "metal"), C2(0, 0, 0.8, 2.2, 1.4, "metal")],
  shelf: (p) => [B(0, 0, 0, 1.75, (p.w ?? 3) / 2, 0.33, "metal")],
  shieldrack: [B(0, 0, 0, 1.4, 0.85, 0.12, "metal")],
  skerry: [C2(-1, 1, -4, -0.2, 6.4, "stone"), C2(-1, 1, -1, 0.9, 4, "stone")],
  smallcrane: [C2(0, 0, 0, 0.36, 0.66, "stone"), C2(0, 0, 0, 4.4, 0.34, "metal")],
  speaker: [B(0, 0, 0, 1.9, 0.4, 0.3, "wood")],
  stairs: (p) => [["r", 0, 0, 0, p.h, p.w / 2, p.d / 2, 0, "metal"], B(-p.w / 2, 0, 0, 0, 0.03, 0.03, "metal", 0)],
  statue: [C2(0, 0, 0, 2, 1.1, "stone"), C2(0, 0, 2, 6, 0.5, "stone")],
  steeple: [B(0, 0, 0, 22, 2.4, 2.4, "wood")],
  stringlights: [],
  swing: [C2(-1.5, 0, 0, 2.3, 0.1, "wood", LOW), C2(1.5, 0, 0, 2.3, 0.1, "wood", LOW)],
  table: (p) => [B(0, 0, 0, 0.78, (p.w ?? 2) / 2, 0.5, "wood", LOW)],
  tankcar: [B(0, 0, 0.26, 4, 1.3, 5.5, "metal")],
  techcrate: [B(0, 0, 0, 0.74, 0.55, 0.4, "metal", LOW)],
  teller: (p) => [B(0, 0, 0, 1.1, (p.w ?? 6) / 2, 0.36, "wood"), B(0, 0.15, 1.1, 2.1, (p.w ?? 6) / 2, 0.03, "glass", 0)],
  tires: [C2(0, 0, 0, 1.04, 0.39, "cloth")],
  toilet: [B(0, -0.05, 0, 0.5, 0.22, 0.3, "stone", LOW)],
  toolrack: [B(0, 0.28, 0, 0.93, 1.1, 0.3, "wood", LOW)],
  totem: [B(0, 0, 0, 6.4, 0.8, 0.2, "metal")],
  tractor: [B(0, 0, 0, 1.6, 0.95, 1.4, "metal")],
  traffic: [C2(0, 0, 0, 4.8, 0.1, "metal", LOW)],
  trampoline: [C2(0, 0, 0, 0.8, 1.7, "cloth", LOW)],
  transformer: [B(0, 0, 0, 3, 1.5, 1.2, "metal")],
  trashbags: [C2(0, 0, 0, 0.5, 0.45, "cloth", LOW)],
  trashcan: [C2(0, 0, 0, 0.92, 0.3, "metal", LOW)],
  treebox: [],
  truck: [B(0, -1.2, 0.4, 3.75, 1.25, 3.4, "metal"), B(0, 3.2, 0, 2.9, 1.2, 1.05, "metal")],
  tunnel: [B(-5.2, 0, 0, 11, 1.8, 0.8, "stone"), B(5.2, 0, 0, 11, 1.8, 0.8, "stone"), B(0, 0, 7.4, 11, 7, 0.8, "stone")],
  tv: [B(0, 0, 0, 1.18, 0.7, 0.21, "metal", LOW)],
  vending: [B(0, 0, 0, 1.9, 0.5, 0.4, "metal")],
  waitbench: (p) => [B(0, -0.05, 0, 0.46, (p.w ?? 3) / 2, 0.25, "cloth", LOW)],
  wall: (p) => [B(0, 0, 0, p.h ?? 1.2, (p.w ?? 6) / 2, 0.2, "stone")],
  walllamp: [],
  well: [C2(0, 0, 0, 0.9, 0.8, "stone")],
  windsock: [C2(0, 0, 0, 5, 0.06, "metal", LOW)],
  woodpile: [B(0, 0, 0, 1.2, 1.3, 0.5, "wood")],
  wrecks: (p) => [B(0, 0, 0, (p.h ?? 2) * 0.9, 0.98, 2, "metal")],
  tree_city: [C2(0, 0, 0, 4, 0.2, "wood", LOW)],
  bush: [],
  boulder: (p) => [C2(0, 0, -0.5, 0.95 * p.s, 0.95 * p.s, "stone")],
  klippa: (p) => {
    const s = p.s, v = p.id % 3, k = v % 2 ? -1 : 1, b = (x, z, y0, y1, hx, hz) => B(x * s, z * s, y0 * s, y1 * s, hx * s, hz * s, "stone");
    return v === 2 ? [b(0, -0.3, -3.2, 0.95, 2.6, 1.3), b(1.7 * k, -1.1, -2, 1.55, 1.45, 1.1), b(-2.3 * k, 0.7, -3.5, -0.65, 1.3, 1.1)] : [b(0, -0.2, -3, 1.2, 1.95, 1.4), b(2.2 * k, 0.3, -3, 0.25, 1.2, 1.1), b(-2.1 * k, 0.4, -3, -0.25, 1.15, 1.1), b(0.5 * k, 1.7, -4, -1.65, 1.35, 0.85)];
  },
  stock: (p) => [B(0, 0, -0.3, 0.56, 0.27, (p.w ?? 5) / 2, "wood", LOW), ...p.id % 2 ? [B(0, -(p.w ?? 5) / 2, -0.3, 1.05, 0.7, 0.24, "wood", LOW)] : []],
  stubbe: (p) => [C2(0, 0, -0.3, 0.44 * p.s, 0.36 * p.s, "wood", LOW)],
  // Rummens möbler (props_rum.ts). Det som sitter på vägg, i tak eller är platt på golvet saknar kollision.
  pillar: (p) => [B(0, 0, 0, p.h ?? 4.2, (p.w ?? 0.55) / 2, (p.w ?? 0.55) / 2, "stone")],
  filecab: (p) => [B(0, 0, 0, 1.36, (p.w ?? 0.92) / 2, 0.31, "metal")],
  binders: (p) => [B(0, 0, 0, p.h ?? 2.05, (p.w ?? 1.6) / 2, 0.19, "wood")],
  cooler: [B(0, 0, 0, 1.4, 0.18, 0.18, "metal", LOW)],
  copier: [B(0, 0, 0, 1, 0.4, 0.31, "metal")],
  station: [B(0, 0, 0, 0.76, 0.8, 0.8, "wood", LOW), B(0, 0, 0.7, 1.24, 0.8, 0.05, "cloth", LOW)],
  sofa: (p) => [B(0, 0, 0, 0.47, (p.w ?? 2.2) / 2, 0.44, "cloth", LOW), B(0, -0.32, 0.4, 0.85, (p.w ?? 2.2) / 2, 0.12, "cloth", LOW)],
  armchair: [B(0, 0, 0, 0.5, 0.43, 0.4, "cloth", LOW), B(0, -0.32, 0.4, 0.92, 0.42, 0.12, "cloth", LOW)],
  lowtable: (p) => [B(0, 0, 0, 0.45, (p.w ?? 1.1) / 2, 0.3, "wood", LOW)],
  plantbig: [C2(0, 0, 0, 0.5, 0.28, "stone", LOW)],
  gate: [B(-0.56, 0, 0, 2.4, 0.06, 0.3, "metal", LOW), B(0.56, 0, 0, 2.4, 0.06, 0.3, "metal", LOW)],
  belt: [B(0, 0, 0, 0.76, 0.37, 1.45, "metal"), B(0, 0, 0, 1.38, 0.46, 0.6, "metal")],
  ticket: [C2(0, 0, 0, 1.3, 0.14, "metal", LOW)],
  vests: [B(0, 0, 0, 1.75, 0.9, 0.25, "cloth")],
  lockbench: (p) => [B(0, 0, 0, 0.47, (p.w ?? 2.4) / 2, 0.2, "wood", LOW)],
  garderob: [B(0, 0, 0, 2.05, 0.575, 0.28, "wood")],
  gunbench: [B(0, 0, 0, 0.92, 1.2, 0.48, "wood")],
  ammo: (p) => [B(0, 0, 0, 1.9, (p.w ?? 1.6) / 2, 0.27, "metal")],
  workbench: (p) => [B(0, 0, 0, 0.92, (p.w ?? 2.6) / 2, 0.38, "wood")],
  toolcab: [B(0, 0, 0, 1, 0.42, 0.26, "metal")],
  hoist: [B(0, 0.1, 0, 0.18, 0.46, 0.85, "metal", LOW), B(0, -0.65, 0, 1.7, 0.1, 0.1, "metal", LOW), B(0, 0.86, 0.5, 1.2, 0.3, 0.3, "metal", LOW)],
  shelving: (p) => [B(0, 0, 0, 2, (p.w ?? 1.7) / 2, 0.25, "metal")],
  retrofridge: [B(0, 0, 0, 1.6, 0.34, 0.31, "metal")],
  kitchen: (p) => [B(0, 0, 0, 0.92, (p.w ?? 2) / 2, 0.31, "wood")],
  plantable: [B(0, 0, 0, 0.82, 1.05, 0.6, "wood", LOW)],
  stool: [C2(0, 0, 0, 0.58, 0.2, "metal", LOW)],
  punchbag: [C2(0, 0, 0.6, 1.9, 0.2, "cloth", LOW)],
  worklight: [C2(0, 0, 0, 1.8, 0.1, "metal", LOW)],
  project: [B(0, 0, 1.32, 2.42, 0.86, 2.05, "metal")],
  bike: [B(0, 0, 0, 1, 0.28, 0.85, "metal", LOW)],
  stashbox: [B(0, 0, 0, 0.68, 0.66, 0.33, "metal", LOW)],
  jerries: [B(0, 0.1, 0, 0.45, 0.5, 0.25, "metal", LOW)],
  baskets: [B(0, 0, 0, 0.5, 0.25, 0.18, "metal", LOW)],
  freezer: (p) => [B(0, 0, 0, 0.95, (p.w ?? 1.8) / 2, 0.4, "metal")],
  magrack: (p) => [B(0, 0, 0, 1.75, (p.w ?? 1.5) / 2, 0.2, "metal")],
  cans: [B(0, 0, 0, 0.7, 0.45, 0.45, "metal", LOW)],
  fruit: (p) => [B(0, 0, 0, 0.95, (p.w ?? 2) / 2, 0.38, "wood")],
  bread: [B(0, 0, 0, 1.7, 0.7, 0.26, "wood")],
  deposit: [],
  writedesk: [B(0, 0, 0, 1.03, 0.78, 0.33, "wood")],
  bust: [B(0, 0, 0, 1.75, 0.23, 0.23, "stone")],
  vitrine: (p) => [B(0, 0, 0, 2.14, (p.w ?? 1) / 2, 0.24, "glass")],
  hightable: [C2(0, 0, 0, 1.08, 0.24, "metal", LOW)],
  wrapped: (p) => [B(0, 0, 0, 0.13 + (3 + Math.floor(p.v * 2)) * 0.345, 0.6, 0.58, "wood")],
  drums: [B(0, 0, 0, 1, 0.6, 0.58, "metal")],
  jack: [B(0, 0.1, 0, 0.42, 0.28, 0.75, "metal", LOW)],
  stove: (p) => [B(0, 0, 0, 0.85, 0.42, 0.32, "metal"), C2(0, -0.12, 0.8, p.h ?? 3, 0.09, "metal", LOW)],
  sacks: [B(0, 0, 0, 0.55, 0.6, 0.28, "cloth", LOW)],
  applebarrel: [C2(0, 0, 0, 0.7, 0.32, "wood", LOW)],
  clothes: (p) => [B(0, 0, 0, 1.6, (p.w ?? 1.6) / 2, 0.22, "cloth")],
  // Hamnen, torget och parken (props_hamn.ts). Sådant som är platt eller mycket litet saknar kollision.
  fishstack: [B(0, 0.1, 0, 0.75, 0.85, 0.55, "wood", LOW)],
  nethill: [C2(0, 0, 0, 0.45, 0.8, "cloth", LOW)],
  lifebuoy: [B(0, 0, 0, 1.9, 0.12, 0.08, "wood", LOW)],
  upturned: [B(0, 0, 0, 0.95, 0.66, 1.75, "wood", LOW)],
  boatstand: [B(0, 0, 0, 1.55, 0.72, 1.9, "wood")],
  fishrack: [B(-1.7, 0, 0, 2.1, 0.07, 0.6, "wood", LOW), B(1.7, 0, 0, 2.1, 0.07, 0.6, "wood", LOW), B(0, 0, 1.05, 2.1, 1.65, 0.3, "cloth", MESH)],
  cabledrum: (p) => p.v > 0.6 ? [C2(0, 0, 0, 0.84, 0.7, "wood", LOW)] : [B(0, 0, 0, 1.44, 0.7, 0.42, "wood")],
  pipestack: [B(0, 0, 0, 0.86, 1.28, 1.3, "stone"), B(0, 0, 0.86, 1.58, 0.85, 1.3, "stone")],
  palletstack: (p) => [B(0, 0, 0, [1.22, 0.88, 1.28][Math.floor(p.v * 3)], 0.6, 0.5, "wood")],
  tarp: [B(0, 0, 0, 1.15, 1.25, 0.75, "cloth"), B(-0.3, 0, 1.1, 1.45, 0.75, 0.6, "cloth")],
  trailerboat: [B(0, -0.2, 0, 1.7, 0.95, 2.3, "wood"), B(0, 2.9, 0, 0.6, 0.3, 0.8, "metal", LOW)],
  lobster: [B(-0.05, 0.1, 0, 0.6, 0.85, 0.45, "wood", LOW)],
  anchor: [C2(0, 0, 0, 0.5, 1.05, "stone", LOW), B(0, 0.1, 0.5, 2.8, 0.2, 0.2, "metal", LOW)],
  reachstacker: [B(0, -0.35, 0, 1.7, 1.5, 2.7, "metal"), B(-0.42, -0.42, 1.5, 3.4, 0.6, 0.8, "metal"), B(0.62, 3.34, 3.4, 4.9, 3.1, 1.25, "metal")],
  stall: [B(0, 0.14, 0, 0.9, 1.3, 0.62, "wood", LOW), B(0, 0.05, 2.25, 2.62, 1.45, 0.95, "cloth", 0)],
  parasol: [C2(0, 0, 0, 0.75, 0.42, "stone", LOW)],
  flowerbed: (p) => [C2(0, 0, 0, 0.42, (p.w ?? 3) / 2, "stone", LOW)],
  phonebooth: [B(0, 0, 0, 2.6, 0.51, 0.51, "metal")],
  pressbord: [B(0, 0, 0, 0.8, 1.12, 0.42, "wood", LOW), B(0, -0.56, 0, 2.06, 1, 0.05, "cloth")],
  postbox: [B(0, 0, 0, 1.33, 0.24, 0.17, "metal", LOW)],
  infoboard: [B(0, 0, 0, 2.05, 0.9, 0.07, "wood")],
  scooters: [B(-0.05, 0, 0, 1, 0.75, 0.45, "metal", LOW)],
  icecart: [B(0, 0, 0, 1.08, 0.56, 0.72, "metal", LOW)],
  townclock: [C2(0, 0, 0, 3.2, 0.2, "metal", LOW)],
  adpillar: [C2(0, 0, 0, 3.4, 0.68, "stone")],
  bikerow: [B(0, 0, 0, 1, 1.45, 0.75, "metal", LOW)],
  rosearch: [B(-0.96, 0, 0, 2, 0.12, 0.34, "wood", LOW), B(0.96, 0, 0, 2, 0.12, 0.34, "wood", LOW)],
  sculpture: [B(0, 0, 0, 0.5, 0.75, 0.75, "stone", LOW), C2(0, 0, 0.5, 2.8, 0.6, "metal")],
  // Byarna (props_by.ts)
  roundpole: (p) => [B(0, 0, 0, 1.1, (p.w ?? 6) / 2, 0.09, "wood", LOW)],
  picket: (p) => [B(0, 0, 0, 0.92, (p.w ?? 6) / 2, 0.05, "wood", LOW)],
  ortsskylt: [C2(-0.72, -0.05, 0, 2.2, 0.06, "metal", LOW), C2(0.72, -0.05, 0, 2.2, 0.06, "metal", LOW)],
  vagvisare: [C2(0, 0, 0, 2.8, 0.07, "metal", LOW)],
  bunting: (p) => [C2(-(p.w ?? 10) / 2, 0, 0, p.h ?? 3.2, 0.07, "wood", LOW), C2((p.w ?? 10) / 2, 0, 0, p.h ?? 3.2, 0.07, "wood", LOW)],
  greenhouse: [B(-1.24, 0, 0, 1.8, 0.1, 1.8, "glass", LOW), B(1.24, 0, 0, 1.8, 0.1, 1.8, "glass", LOW), B(0, -1.8, 0, 2.2, 1.3, 0.08, "glass", LOW), B(-0.9, 0, 0, 0.6, 0.4, 1.7, "wood", LOW), B(0.9, 0, 0, 0.6, 0.4, 1.7, "wood", LOW)],
  veggies: [],
  scarecrow: [C2(0, 0, 0, 1.9, 0.2, "cloth", LOW)],
  beehives: (p) => [B(0, 0, 0, 1, ((p.w ?? 3) * 0.86 - 0.3) / 2, 0.28, "wood", LOW)],
  outhouse: [B(0, 0, 0, 2.5, 0.68, 0.68, "wood")],
  henhouse: [B(0, 0, 0, 1.5, 0.76, 0.56, "wood")],
  milkstand: [B(0, 0, 0, 0.85, 0.85, 0.52, "wood", LOW), B(0, 0, 0.85, 1.55, 0.7, 0.2, "metal", LOW)],
  longtable: (p) => [B(0, 0, 0, 0.77, (p.w ?? 5) / 2, 0.42, "wood", LOW), B(0, -0.86, 0, 0.47, (p.w ?? 5) / 2, 0.15, "wood", LOW), B(0, 0.86, 0, 0.47, (p.w ?? 5) / 2, 0.15, "wood", LOW)],
  wheelbarrow: [B(0, 0, 0, 0.68, 0.32, 0.5, "metal", LOW)],
  windmill: [C2(0, 0, 0, 0.72, 1.45, "stone"), C2(0, 0, 0.7, 2, 0.35, "wood"), B(0, 0, 2, 5.4, 1.37, 1.52, "wood")],
  runestone: [B(0, 0, 0, 2.3, 0.72, 0.24, "stone")],
  dalahorse: [B(0, 0, 0, 0.67, 2.1, 1.15, "stone"), B(-0.15, 0, 0.67, 3.3, 1.65, 0.62, "wood"), B(1.3, 0, 3.2, 4.7, 0.8, 0.55, "wood")],
  campfire: [C2(0, 0, 0, 0.3, 0.6, "stone", LOW)],
  lean: [B(0, -1, 0, 2.6, 1.7, 0.14, "wood"), B(-1.7, 0, 0, 1.15, 0.12, 1, "wood", LOW), B(1.7, 0, 0, 1.15, 0.12, 1, "wood", LOW), B(0, 0, 0, 0.38, 1.7, 1, "wood", LOW)],
  huntstand: [...[-1, 1].flatMap((x) => [-1, 1].map((z) => C2(x * 0.8, z * 0.8, 0, 3.6, 0.1, "wood", LOW))), B(0, 0, 3.55, 4.5, 0.8, 0.8, "wood")],
  sawbench: [B(0.1, 0, 0, 0.86, 1.2, 0.45, "wood", LOW), B(0.1, -1.4, 0, 0.27, 1.3, 0.35, "wood", LOW)],
  stump: [C2(0, 0, 0, 0.47, 0.34, "wood", LOW)],
  tent: [B(0, 0, 0, 0.7, 0.85, 1.25, "cloth"), B(0, 0, 0.7, 1.3, 0.35, 1.25, "cloth")],
  swimpool: (p) => {
    const w2 = (p.w ?? 7) / 2, d = (p.d ?? 4) / 2;
    return [B(0, d + 0.22, 0, 0.26, w2 + 0.45, 0.22, "stone", LOW), B(0, -d - 0.22, 0, 0.26, w2 + 0.45, 0.22, "stone", LOW), B(w2 + 0.22, 0, 0, 0.26, 0.22, d, "stone", LOW), B(-w2 - 0.22, 0, 0, 0.26, 0.22, d, "stone", LOW)];
  },
  lounger: [B(0, 0.1, 0, 0.4, 0.32, 0.85, "cloth", LOW)],
  grill: [C2(0, 0, 0, 1.1, 0.3, "metal", LOW)],
  evcharger: [B(0, 0, 0, 1.42, 0.16, 0.12, "metal", LOW)],
  caravan: [B(0, 0, 0.3, 2.42, 1, 2.2, "metal"), B(0, -2.7, 0, 0.55, 0.3, 0.5, "metal", LOW)],
  sauna: [B(0, 0, 0, 2.3, 1.55, 1.35, "wood"), B(0, 0, 2.3, 3, 0.9, 1.35, "wood")],
  hottub: [C2(0, 0, 0, 0.97, 1.05, "wood", LOW), B(1.38, 0, 0, 1, 0.22, 0.22, "metal", LOW)],
  beachhut: [B(0, 0, 0, 2.3, 0.88, 0.92, "wood"), B(0, 1.05, 0, 0.31, 0.9, 0.35, "wood", LOW)],
  smokehouse: [B(0, 0, 0, 2.7, 1.02, 0.98, "wood")],
  picnic: [B(0, 0, 0, 0.77, 0.9, 0.38, "wood", LOW), B(0, -0.72, 0, 0.47, 0.9, 0.14, "wood", LOW), B(0, 0.72, 0, 0.47, 0.9, 0.14, "wood", LOW)],
  kayaks: [B(0, 0, 0, 1.5, 1.7, 0.45, "wood", LOW)],
  deckchairs: [B(-0.62, 0, 0, 0.6, 0.3, 0.45, "cloth", LOW), B(0.62, 0, 0, 0.6, 0.3, 0.45, "cloth", LOW)],
  guardtower: [...[-1, 1].flatMap((x) => [-1, 1].map((z) => C2(x * 0.82, z * 0.72, 0, 1.7, 0.09, "wood", LOW))), B(0, 0, 1.65, 1.78, 0.85, 0.75, "wood"), B(0, -0.66, 1.74, 3.1, 0.75, 0.05, "wood")],
  bigrowboat: [B(0, 0, 0, 0.55, 0.62, 1.7, "wood", LOW)],
  sandcastle: [],
  mower: [],
  gnome: []
};

// src/shared/world/tak.ts
var SPRANG = 0.3;
var SPRANG_STUGA = 0.45;
var KRANS_T = 0.28;
var HP = Math.PI / 2;
var stuga = (b) => b.style === "falu" || b.style === "villa" || b.style === "boat" || b.style === "barn" || b.style === "church";
var platTak = (b) => b.style === "church" || b.style === "ind" || b.style === "plaster" && b.roofTint === 3356735 || b.roofTint === 6262655;
var tom = (x, z, yaw, hw, hd, H4) => ({ k: "platt", x, z, yaw, c: Math.cos(yaw), n: Math.sin(yaw), hw, hd, H: H4, y: H4, lut: 0, topp: H4, X: hw, Z: hd, rx: 0, X1: 0, Z1: 0, y1: H4, lut2: 0, krans: 0, plat: false, b: null, s: null });
function takPa(b) {
  const zr = b.ridge === "z" && b.roof !== "flat" && b.roof !== "saw", hw = (zr ? b.d : b.w) / 2, hd = (zr ? b.w : b.d) / 2, H4 = b.y0 + b.h, t = tom(b.x, b.z, b.yaw + (zr ? HP : 0), hw, hd, H4);
  t.b = b;
  t.plat = platTak(b);
  if (b.roof === "flat") {
    const ind = b.style === "ind";
    t.y = t.topp = H4 + (ind ? 0.05 : 0.1);
    t.krans = ind ? 0.22 : 0.54;
    t.plat = false;
  } else if (b.roof === "saw") {
    t.k = "sag";
    t.lut = 2 / (b.w / 4);
    t.topp = H4 + 2;
  } else if (b.roof === "gable") {
    const cot = stuga(b), ov = cot ? SPRANG_STUGA : SPRANG;
    t.k = "sadel";
    t.lut = b.style === "church" ? 1.25 : b.style === "boat" ? 0.95 : cot ? 0.85 : 0.72;
    t.topp = H4 + hd * t.lut;
    t.X = hw + ov;
    t.Z = hd + ov;
    t.rx = hw;
  } else if (b.roof === "hip") {
    t.k = "valm";
    const rise = Math.min(hw, hd) * 0.62;
    t.X = hw + SPRANG;
    t.Z = hd + SPRANG;
    t.y = H4 - 0.02;
    t.lut = (rise + 0.02) / t.Z;
    t.topp = H4 + rise;
    t.rx = Math.max(0, t.X - t.Z);
  } else {
    t.k = "mansard";
    const u = SPRANG * 0.6;
    t.X = hw + u;
    t.Z = hd + u;
    t.X1 = hw - 1.15;
    t.Z1 = hd - 1.15;
    t.lut = 2.5 / (1.15 + u);
    t.y1 = H4 + 2.5;
    t.topp = t.y1 + t.Z1 * 0.36;
    t.rx = Math.max(0.2, t.X1 - t.Z1);
    t.lut2 = (t.topp - t.y1) / (t.X1 - t.rx);
  }
  return t;
}
function takPaLokal(s) {
  if (!s.roofed) return null;
  if (s.style === "modern" || s.kind === "skrot") {
    const t2 = tom(s.x, s.z, s.yaw, s.w / 2, s.d / 2, s.y + s.h);
    t2.s = s;
    t2.y = t2.topp = s.y + s.h + 0.14;
    t2.krans = 0.18;
    return t2;
  }
  const cot = s.style === "falu" || s.style === "boat" || s.style === "villa", hw = s.w / 2 + 0.15, hd = s.d / 2 + 0.15, H4 = s.y + s.h + 0.02, t = tom(s.x, s.z, s.yaw, hw, hd, H4);
  t.s = s;
  t.k = "sadel";
  t.lut = s.kind === "lager" ? 0.42 : cot ? 0.8 : 0.5;
  t.topp = H4 + hd * t.lut;
  t.X = hw + 0.5;
  t.Z = hd + 0.5;
  t.rx = hw;
  t.plat = s.kind === "lager" || s.kind === "gomstalle";
  return t;
}
var takLokal = (t, x, z) => {
  const dx = x - t.x, dz = z - t.z;
  return [dx * t.c - dz * t.n, dx * t.n + dz * t.c];
};
var takVarld = (t, lx, lz) => [t.x + lx * t.c + lz * t.n, t.z - lx * t.n + lz * t.c];
function takYta(t, lx, lz) {
  const ax = Math.abs(lx), az = Math.abs(lz);
  switch (t.k) {
    case "platt":
      return t.y;
    case "sadel":
      return t.H + t.lut * (t.hd - az);
    case "valm":
      return Math.min(t.topp, t.y + t.lut * Math.min(t.Z - az, t.X - ax));
    case "mansard":
      return ax <= t.X1 && az <= t.Z1 ? Math.min(t.topp, t.y1 + Math.min((t.Z1 - az) * 0.36, (t.X1 - ax) * t.lut2)) : t.H + t.lut * Math.min(t.Z - az, t.X - ax);
    case "sag": {
      const sw = t.hw / 2, f = Math.min(3.9999, Math.max(0, (lx + t.hw) / sw));
      return t.H + (f - Math.floor(f)) * 2;
    }
  }
}
var inomTak = (t, lx, lz, m = 0) => Math.abs(lx) <= t.hw + m && Math.abs(lz) <= t.hd + m;
function takHojd(t, x, z) {
  const [lx, lz] = takLokal(t, x, z);
  return inomTak(t, lx, lz) ? takYta(t, lx, lz) : -Infinity;
}
function takSaker(t, fritt = []) {
  const b = t.b, ut3 = [];
  if (t.k === "platt" || t.k === "sag") return ut3;
  if (!b) {
    const s = t.s;
    if (s.style === "falu" || s.style === "boat" || s.style === "villa") ut3.push({ k: "skorsten", x: t.hw * 0.45, y: t.topp - 0.7, z: 0.4, ry: 0, w: 0.62 });
    return ut3;
  }
  const r = new Rng(b.seed * 3 + 41), cot = stuga(b), F = fritt.map((f) => {
    const [x, z] = takLokal(t, f.x, f.z);
    return { x, z, r: f.r };
  });
  const fri = (x, z, m) => !F.some((f) => (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z) < (f.r + m) * (f.r + m));
  const pipa = (x, z, y, max) => {
    for (let q = 0; q <= max * 4; q++) {
      const u = x + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.5;
      if (Math.abs(u) > max || !fri(u, z, 0.75)) continue;
      ut3.push({ k: "skorsten", x: u, y, z, ry: 0, w: cot ? 0.62 : 0.8 });
      return;
    }
  };
  if (t.k === "sadel") {
    if (b.style !== "church" && b.style !== "barn" && b.style !== "boat" && b.style !== "ind") pipa(r.range(-t.hw * 0.4, t.hw * 0.4), t.hd * 0.12, t.topp - 0.6, t.hw - 1.4);
    if (!cot && b.floors > 1) {
      const n3 = Math.floor((t.hw * 2 - 2) / 3.6), z = t.hd * 0.72, y = t.H + t.hd * 0.28 * t.lut;
      for (const q of [1, -1]) for (let i = 0; i < n3; i++) {
        const x = (i - (n3 - 1) / 2) * 3.6;
        if (fri(x, q * (z - 0.7), 1)) ut3.push({ k: "kupa", x, y, z: q * z, ry: q > 0 ? 0 : Math.PI, w: 1.2 });
      }
    }
  } else if (t.k === "valm") {
    pipa(t.rx * 0.4, -0.6, t.topp - 0.9, Math.max(0.6, t.rx));
    pipa(-t.rx * 0.6, 0.6, t.topp - 0.9, Math.max(0.6, t.rx));
  } else {
    pipa(t.rx * 0.5 + 0.4, 0.5, t.topp - 0.9, t.X1 - 1);
    pipa(-t.rx * 0.7 - 0.4, -0.5, t.topp - 0.9, t.X1 - 1);
    for (const [ry, len, dep] of [[0, t.X * 2, t.hd], [Math.PI, t.X * 2, t.hd], [HP, t.Z * 2, t.hw], [-HP, t.Z * 2, t.hw]]) {
      const n3 = Math.floor((len - 1.4) / 2.7), c = Math.cos(ry), s = Math.sin(ry);
      for (let i = 0; i < n3; i++) {
        const u = (i - (n3 - 1) / 2) * 2.7, v = dep - 0.32, x = u * c + v * s, z = -u * s + v * c;
        if (fri(x, z, 0.85)) ut3.push({ k: "mkupa", x, y: t.H + 0.45, z, ry, w: 1.3 });
      }
    }
  }
  return ut3;
}
function krans(t, fritt) {
  const ut3 = [];
  if (t.k !== "platt" || !t.krans) return ut3;
  const F = fritt.map((f) => {
    const [x, z] = takLokal(t, f.x, f.z);
    return { x, z, r: f.b };
  }).filter((f) => f.r > 0), h = KRANS_T / 2;
  for (const [lx, L, at] of [[true, t.hw, t.hd - h], [true, t.hw, h - t.hd], [false, t.hd - KRANS_T, t.hw - h], [false, t.hd - KRANS_T, h - t.hw]]) {
    const hal2 = F.filter((f) => Math.abs((lx ? f.z : f.x) - at) < 0.9).map((f) => [(lx ? f.x : f.z) - f.r, (lx ? f.x : f.z) + f.r]).sort((a2, b) => a2[0] - b[0]);
    let a = -L;
    for (const [p, q] of [...hal2, [L, L]]) {
      const e = Math.min(p, L);
      if (e - a > 0.05) ut3.push(lx ? [(a + e) / 2, at, (e - a) / 2, true] : [at, (a + e) / 2, (e - a) / 2, false]);
      a = Math.max(a, q);
    }
  }
  return ut3;
}
function rasskydd(t, fritt) {
  const ut3 = [];
  if (t.k === "platt" || t.k === "sag" || t.b && stuga(t.b) || t.s && t.s.kind !== "lager") return ut3;
  const F = fritt.map((f) => {
    const [x, z] = takLokal(t, f.x, f.z);
    return { x, z, r: f.b };
  }).filter((f) => f.r > 0), man = t.k === "mansard", hw = man ? t.X1 - 0.08 : t.hw - 0.4, hd = man ? t.Z1 - 0.08 : t.hd - 0.4;
  for (const [ry, L, at] of [[0, man ? hw : t.k === "sadel" ? t.hw - 0.15 : hw, hd], [Math.PI, man ? hw : t.k === "sadel" ? t.hw - 0.15 : hw, hd], [HP, hd, hw], [-HP, hd, hw]]) {
    if (t.k === "sadel" && ry !== 0 && ry !== Math.PI) continue;
    const c = Math.cos(ry), s = Math.sin(ry);
    const hal2 = F.map((f) => ({ u: f.x * c - f.z * s, v: f.x * s + f.z * c, r: f.r })).filter((f) => Math.abs(f.v - at) < 1).map((f) => [f.u - f.r, f.u + f.r]).sort((a2, b) => a2[0] - b[0]);
    let a = -L;
    for (const [p, q] of [...hal2, [L, L]]) {
      const e = Math.min(p, L);
      if (e - a > 0.5) {
        const u = (a + e) / 2, x = u * c + at * s, z = -u * s + at * c;
        ut3.push({ x, z, y: takYta(t, x, z), ry, L: (e - a) / 2, lut: man ? Math.abs(c) > 0.5 ? 0.36 : t.lut2 : t.lut });
      }
      a = Math.max(a, q);
    }
  }
  return ut3;
}
function takFormer(t, fritt = []) {
  const ut3 = [], mat = t.k === "platt" ? "dirt" : t.plat ? "metal" : "stone";
  const lada3 = (lx, lz, y0, y1, hx, hz, ry = 0, m = mat, f = F_SOLID) => {
    const [x, z] = takVarld(t, lx, lz);
    ut3.push(boxShape(x, z, y0, y1, hx, hz, t.yaw + ry, f, m));
  };
  const ramp = (lx, lz, ya, yb, hx, hz, ry, f = F_SOLID, bas = ya, m = mat) => {
    const [x, z] = takVarld(t, lx, lz), s = rampShape(x, z, ya, yb, hx, hz, t.yaw + ry, 0, f, m);
    s.y0 = bas;
    ut3.push(s);
  };
  const tri = (P2, ry, lut, yta2, bas, f = F_SOLID) => {
    const mx = (P2[0][0] + P2[1][0] + P2[2][0]) / 3, mz = (P2[0][1] + P2[1][1] + P2[2][1]) / 3, c = Math.cos(ry), s = Math.sin(ry), q = P2.map(([x2, z2]) => [(x2 - mx) * c - (z2 - mz) * s, (x2 - mx) * s + (z2 - mz) * c]);
    if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q.reverse();
    const [x, z] = takVarld(t, mx, mz), o2 = triShape(x, z, bas, yta2(mx, mz), q.flat(), t.yaw + ry, f, mat);
    o2.slope = lut * o2.hz;
    ut3.push(o2);
  };
  const yta = (x, z) => takYta(t, x, z);
  const fall = (hw, hd, rx, lz, lx, y, bas) => {
    const top = y(0, 0);
    for (const q of [1, -1]) {
      if (rx > 0.01) ramp(0, q * hd / 2, y(0, hd), top, rx, hd / 2, q > 0 ? Math.PI : 0, F_SOLID, bas);
      for (const s of [1, -1]) tri([[s * rx, 0], [s * rx, q * hd], [s * hw, q * hd]], q > 0 ? Math.PI : 0, lz, (_, z) => y(0, z), bas);
    }
    for (const s of [1, -1]) tri([[s * rx, 0], [s * hw, hd], [s * hw, -hd]], s > 0 ? -HP : HP, lx, (x) => y(x, 0), bas);
  };
  if (t.k === "platt") {
    lada3(0, 0, t.H - 0.3, t.y, t.hw, t.hd);
    if (t.s) ut3[0].y0 = t.H;
    for (const [x, z, L, lx] of krans(t, fritt)) lada3(x, z, t.y, t.y + t.krans, lx ? L : KRANS_T / 2, lx ? KRANS_T / 2 : L, 0, "stone");
  } else if (t.k === "sadel") {
    for (const q of [1, -1]) ramp(0, q * t.hd / 2, t.H, t.topp, t.hw, t.hd / 2, q > 0 ? Math.PI : 0, F_SOLID | (t.lut > 1.1 ? F_BRANT : 0));
  } else if (t.k === "valm") fall(t.hw, t.hd, t.rx, t.lut, t.lut, yta, t.H - 0.1);
  else if (t.k === "sag") {
    const sw = t.hw / 2;
    for (let i = 0; i < 4; i++) ramp(-t.hw + (i + 0.5) * sw, 0, t.H, t.H + 2, t.hd, sw / 2, HP, F_SOLID, t.H - 0.1);
  } else {
    const f = F_SOLID | F_BRANT, yv = t.H + t.lut * (t.Z - t.hd), bz = (t.hd - t.Z1) / 2, bas = t.H - 0.1;
    lada3(0, 0, bas, t.y1, t.X1, t.Z1);
    fall(t.X1, t.Z1, t.rx, 0.36, t.lut2, yta, t.y1 - 0.1);
    for (const q of [1, -1]) {
      ramp(0, q * (t.Z1 + bz), yv, t.y1, t.X1, bz, q > 0 ? Math.PI : 0, f, bas);
      ramp(q * (t.X1 + bz), 0, yv, t.y1, t.Z1, bz, q > 0 ? -HP : HP, f, bas);
      for (const s of [1, -1]) {
        tri([[s * t.X1, q * t.Z1], [s * t.X1, q * t.hd], [s * t.hw, q * t.hd]], q > 0 ? Math.PI : 0, t.lut, (_, z) => t.H + t.lut * (t.Z - Math.abs(z)), bas, f);
        tri([[s * t.X1, q * t.Z1], [s * t.hw, q * t.Z1], [s * t.hw, q * t.hd]], s > 0 ? -HP : HP, t.lut, (x) => t.H + t.lut * (t.X - Math.abs(x)), bas, f);
      }
    }
  }
  for (const s of rasskydd(t, fritt)) lada3(s.x, s.z, s.y - 0.1, s.y + 0.6 + s.lut * 0.36, s.L, 0.03, s.ry, "metal", F_MOVE);
  for (const s of takSaker(t, fritt)) {
    const c = Math.cos(s.ry), n3 = Math.sin(s.ry);
    if (s.k === "skorsten") lada3(s.x, s.z, s.y, s.y + 1.86, s.w / 2 + 0.03, s.w * 0.4 + 0.03, 0, "stone");
    else if (s.k === "kupa") ramp(s.x - 0.78 * n3, s.z - 0.78 * c, s.y + 1.24, s.y + 1.58, 0.68, 0.95, s.ry + Math.PI, F_SOLID, s.y - 0.3);
    else lada3(s.x - 0.55 * n3, s.z - 0.55 * c, s.y - 0.4, s.y + 1.78, 0.68, 0.76, s.ry);
  }
  return ut3;
}

// src/shared/world/exterior.ts
var H2 = Math.PI / 2;
var U3 = Math.PI;
var SIZE = {
  brandtrappa: [3.9, 2.6],
  brandstege: [0.6, 1.3],
  stall: [1.5, 1.3],
  parasol: [1.15, 1.15],
  nethill: [1.1, 0.9],
  ropecoil: [0.42, 0.42],
  fishstack: [0.9, 0.7],
  chess: [2.2, 2.2],
  pigeons: [1.4, 1.2],
  gulls: [1.2, 0.8],
  sandcastle: [0.7, 0.7],
  gnome: [0.25, 0.25],
  mower: [0.45, 0.8],
  icecart: [0.95, 1],
  pond: [3.8, 3],
  bunting: (p) => [(p.w ?? 10) / 2 + 0.2, 0.3],
  veggies: (p) => [(p.w ?? 4) / 2, (p.d ?? 3) / 2],
  greenhouse: [1.45, 2],
  longtable: (p) => [(p.w ?? 5) / 2 + 0.1, 1.2],
  windmill: [2.2, 3],
  henhouse: [0.95, 1.4],
  lean: [1.9, 1.3],
  huntstand: [1.1, 1.9],
  sawbench: [1.3, 1.5],
  tent: [1.15, 1.45],
  swimpool: (p) => [(p.w ?? 7) / 2 + 0.6, (p.d ?? 4) / 2 + 0.6],
  lounger: [0.45, 1.05],
  grill: [0.5, 0.5],
  caravan: [1.4, 3.2],
  picnic: [1, 1],
  deckchairs: [1.1, 0.7],
  guardtower: [1.1, 1.6],
  campfire: [1.9, 1.9],
  reachstacker: [2, 4.4],
  trailerboat: [1.2, 3.4],
  smokehouse: [1.15, 1.15],
  beachhut: [1, 1.4],
  hottub: [1.6, 1.15],
  sauna: [1.65, 1.6],
  bush: [0.4, 0.4],
  hens: [0.1, 0.1],
  ducks: [0.1, 0.1],
  sheep: [0.1, 0.1],
  cows: [0.1, 0.1],
  ortsskylt: [0.9, 0.25],
  roundpole: (p) => [(p.w ?? 6) / 2, 0.14],
  picket: (p) => [(p.w ?? 6) / 2, 0.1]
};
var half = (T2, p) => {
  const q = T2[p.t];
  return !q ? null : typeof q === "function" ? q(p) : q;
};
var Box = class {
  constructor(x, z, hx, hz, yaw, soft = 0) {
    this.x = x;
    this.z = z;
    this.hx = hx;
    this.hz = hz;
    this.soft = soft;
    this.c = Math.cos(yaw);
    this.n = Math.sin(yaw);
    this.r = Math.hypot(hx, hz);
  }
  x;
  z;
  hx;
  hz;
  soft;
  c;
  n;
  r;
};
function apart(a, b, ux, uz) {
  return Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz) > a.hx * Math.abs(ux * a.c - uz * a.n) + a.hz * Math.abs(ux * a.n + uz * a.c) + b.hx * Math.abs(ux * b.c - uz * b.n) + b.hz * Math.abs(ux * b.n + uz * b.c);
}
function hits(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, R3 = a.r + b.r;
  return dx * dx + dz * dz < R3 * R3 && !apart(a, b, a.c, -a.n) && !apart(a, b, a.n, a.c) && !apart(a, b, b.c, -b.n) && !apart(a, b, b.n, b.c);
}
var Yard = class {
  g = /* @__PURE__ */ new Map();
  add(b) {
    for (let i = Math.floor((b.x - b.r) / 8); i <= Math.floor((b.x + b.r) / 8); i++) for (let k = Math.floor((b.z - b.r) / 8); k <= Math.floor((b.z + b.r) / 8); k++) {
      const q = i * 4096 + k, L = this.g.get(q);
      if (L) L.push(b);
      else this.g.set(q, [b]);
    }
  }
  /** soft: 0 = allt räknas, 1 = träd och lampor får stå i vägen. */
  free(b, soft = 0) {
    for (let i = Math.floor((b.x - b.r) / 8); i <= Math.floor((b.x + b.r) / 8); i++) for (let k = Math.floor((b.z - b.r) / 8); k <= Math.floor((b.z + b.r) / 8); k++) for (const o2 of this.g.get(i * 4096 + k) ?? []) if (o2.soft <= (soft ? 0 : 9) && hits(b, o2)) return false;
    return true;
  }
};
function foot(p) {
  const s = half(SIZE, p), k = p.t === "bush" || p.t === "tree_city" ? p.s : 1;
  if (s) return [0, 0, s[0] * k, s[1] * k];
  const q = PROP_COL[p.t], L = !q ? [] : typeof q === "function" ? q(p) : q;
  if (!L.length) return [0, 0, 0.3, 0.3];
  let a = 9e9, b = -9e9, c = 9e9, d = -9e9;
  for (const e of L) {
    if (e[3] > 2.4) continue;
    const hx = e[5], hz = e[0] === "c" ? e[5] : e[6];
    a = Math.min(a, e[1] - hx);
    b = Math.max(b, e[1] + hx);
    c = Math.min(c, e[2] - hz);
    d = Math.max(d, e[2] + hz);
  }
  return a > b ? [0, 0, 0.3, 0.3] : [(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2];
}
var boxOf = (p, pad = 0) => {
  const [ox, oz, hx, hz] = foot(p), c = Math.cos(p.r), n3 = Math.sin(p.r);
  return new Box(p.x + ox * c + oz * n3, p.z - ox * n3 + oz * c, Math.max(0.03, hx + pad), Math.max(0.03, hz + pad), p.r);
};
var FLAT = /* @__PURE__ */ new Set(["rails", "runway", "graffiti", "puddle", "walllamp", "ac", "treebox", "pier", "skerry", "rwlight"]);
var MISS = [];
function dress(m, S3) {
  const Y = new Yard();
  let id = 95e4;
  MISS.length = 0;
  for (const s of S3.streets) Y.add(new Box(s.x, s.z, s.hx, s.hz, 0));
  for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
    const a = r.pts[i], b = r.pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
    Y.add(new Box((a.x + b.x) / 2, (a.z + b.z) / 2, L / 2 + 0.3, r.w / 2 + 0.35, Math.atan2(-dz, dx)));
  }
  for (const b of m.buildings) if (!b.lift) Y.add(new Box(b.x, b.z, b.w / 2 + 0.25, b.d / 2 + 0.25, b.yaw));
  for (const s of m.shells) Y.add(new Box(s.x, s.z, s.w / 2 + 0.25, s.d / 2 + 0.25, s.yaw));
  for (const d of m.doors) Y.add(new Box(d.x, d.z, d.w / 2 + 0.3, 2.3, d.yaw));
  for (const c of m.cars) Y.add(new Box(c.x, c.z, 1.3, 2.9, c.yaw));
  for (const p of m.peds) p.pts.forEach((a, i) => {
    const b = p.pts[(i + 1) % p.pts.length], dx = b.x - a.x, dz = b.z - a.z;
    Y.add(new Box((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(dx, dz) / 2 + 0.4, 0.55, Math.atan2(-dz, dx)));
  });
  for (const p of m.props) if (!FLAT.has(p.t) && (p.id < 9e5 || p.id >= 98e4 && p.y < 2) && !(p.t === "fishboat" || p.t === "ferry" || p.t === "rowboat")) {
    const b = boxOf(p);
    if (p.t.startsWith("lamp") || p.t === "bush" || p.t === "tree_city") b.soft = 1;
    Y.add(b);
  }
  for (const t of m.trees) Y.add(new Box(t.x, t.z, 0.45 * t.s, 0.45 * t.s, 0, 1));
  for (const r of m.rocks) Y.add(new Box(r.x, r.z, r.s, r.s, 0));
  for (const s of m.scraps) Y.add(new Box(s.x, s.z, 0.9, 0.9, 0));
  for (const p of m.poles) Y.add(new Box(p.x, p.z, 0.4, 0.4, 0));
  for (const l of m.loot) Y.add(new Box(l.x, l.z, 0.9, 0.9, 0));
  for (const n3 of m.npcs) Y.add(new Box(n3.x, n3.z, 0.7, 0.7, 0));
  for (const c of m.clearings) Y.add(new Box(c.x, c.z, c.r * 0.75, c.r * 0.75, 0));
  for (const s of [...m.spawns.police, ...m.spawns.crime]) Y.add(new Box(s.x, s.z, 0.9, 0.9, 0));
  const make = (t, x, z, r, o2) => ({ id, t, r, s: 1, v: hash2(id, 77), ...o2, x, z, y: o2.y ?? S3.height(x, z) });
  const push = (p) => {
    p.id = id++;
    m.props.push(p);
    return p;
  };
  const put = (t, x, z, r = 0, o2 = {}, pad = 0.4, reach = 5) => {
    for (let q = 0; q <= reach; q += 0.5) {
      const n3 = q ? Math.max(6, Math.round(q * 7)) : 1;
      for (let i = 0; i < n3; i++) {
        const a = i / n3 * U3 * 2, p = make(t, x + Math.sin(a) * q, z + Math.cos(a) * q, r, o2);
        if (!Y.free(boxOf(p, pad))) continue;
        Y.add(boxOf(p));
        return push(p);
      }
    }
    MISS.push(`${t} ${x.toFixed(0)},${z.toFixed(0)}`);
    return null;
  };
  const fell = (b) => {
    m.trees = m.trees.filter((t) => !hits(b, new Box(t.x, t.z, 0.35 * t.s, 0.35 * t.s, 0)));
  };
  const nail = (t, x, z, r = 0, o2 = {}) => {
    const p = make(t, x, z, r, o2), b = boxOf(p);
    if (!Y.free(boxOf(p, -0.16), 1)) return null;
    fell(b);
    Y.add(b);
    return push(p);
  };
  const all = (L) => {
    for (const [t, x, z, r, o2] of L) put(t, x, z, r, o2);
  };
  const fence = (t, pts, seg = 3, o2 = {}) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n3 = Math.max(1, Math.round(L / seg)), r = Math.atan2(az - bz, bx - ax);
      for (let k = 0; k < n3; k++) {
        const f = (k + 0.5) / n3;
        nail(t, ax + (bx - ax) * f, az + (bz - az) * f, r, { ...o2, w: L / n3 });
      }
    }
  };
  const hedge = (ax, az, bx, bz, s = 0.8) => {
    const L = Math.hypot(bx - ax, bz - az), n3 = Math.max(1, Math.round(L / (0.85 * s)));
    for (let k = 0; k <= n3; k++) {
      const f = k / n3, p = make("bush", ax + (bx - ax) * f, az + (bz - az) * f, 0, { s: s * (0.92 + hash2(id, 5) * 0.16) });
      if (Y.free(boxOf(p, -0.1))) {
        push(p);
        Y.add(boxOf(p));
      } else id++;
    }
  };
  const glow = (p, c, i, r, h, k = "street") => {
    if (p) m.lights.push({ x: p.x, y: p.y + h, z: p.z, c, i, r, k });
  };
  const seller2 = (p, lx, lz) => {
    if (!p) return;
    const c = Math.cos(p.r), n3 = Math.sin(p.r);
    m.npcs.push({ x: p.x + lx * c + lz * n3, y: p.y, z: p.z - lx * n3 + lz * c, yaw: p.r + U3, k: "seller", shell: -1, key: p.txt ?? p.t });
  };
  torget();
  parken();
  fiskhamnen();
  containerhamnen();
  bjorkby();
  tallmo();
  ostervik();
  strandnas();
  vagar2();
  folk();
  klader();
  infarter();
  polisgarden();
  taken4();
  function torget() {
    const K = [["frukt", 14172975], ["blom", 14178958], ["ost", 14722618], ["fisk", 3112880], ["honung", 3967578], ["stick", 8018600]];
    [18.2, 22, 25.8, 38.2, 42, 45.8].forEach((x, i) => {
      const p = put("stall", x, 123.2, U3, { txt: K[i][0], c: K[i][1] }, 0.25, 3);
      seller2(p, 0.1, -0.75);
      glow(p, 16761466, 0.55, 6, 2.1);
    });
    for (const [x, z, c] of [[19.2, 109.6, 14172975], [19.8, 117.2, 14172975], [44.4, 108.8, 3112880], [43.6, 116.6, 3112880], [23, 113.2, 14172975]]) glow(put("parasol", x, z, hash2(x, z) * 3, { c }), 16763024, 0.35, 5, 2.1);
    all([["flowerbed", 24.6, 101.6, 0, { w: 2.8 }], ["flowerbed", 39.4, 101.6, 0, { w: 2.8 }], ["chess", 50.4, 106.6, 0], ["infoboard", 36.4, 98.4, 0], ["phonebooth", 53.6, 119.4, -H2], ["postbox", 53.8, 103.2, -H2], ["townclock", 32, 119.4, 0], ["bikerow", 11.2, 106.6, H2], ["adpillar", 53.4, 110.4], ["adpillar", 11, 122.6], ["pigeons", 28.4, 108.6, 0.4, { w: 9 }], ["pigeons", 36.6, 116.6, 1.4, { w: 7 }], ["scooters", 11.4, 101.6, H2]]);
    seller2(put("icecart", 36.6, 107.2, 0.5), 0, -1);
  }
  function parken() {
    const w2 = put("pond", 45.4, 57.4, 0.3);
    if (w2) push(make("ducks", w2.x, w2.z, 0, { w: 4, d: 2, y: w2.y }));
    all([["picnic", 22, 49.4, 0.5], ["picnic", 40.6, 39, 1.2], ["picnic", 24.6, 60.6, 0.1], ["sculpture", 24.4, 26.4, 0.4], ["flowerbed", 44, 32.4, 0, { w: 2.4 }], ["flowerbed", 51, 32.4, 0, { w: 2.4 }], ["flowerbed", 14.4, 34, 0, { w: 2.4 }], ["pigeons", 22.4, 30.2, 0.8, { w: 7 }], ["bikerow", 11.4, 47, H2], ["infoboard", 12.4, 26, H2], ["chess", 38.4, 55, 0]]);
    const a = put("rosearch", 32, 52.4, 0);
    if (a) for (const s of [-1, 1]) hedge(a.x + s * 1.5, a.z, a.x + s * 5.6, a.z, 0.8);
    const b = put("rosearch", 32, 35.6, 0);
    if (b) for (const s of [-1, 1]) hedge(b.x + s * 1.5, b.z, b.x + s * 5.6, b.z, 0.8);
    hedge(13, 23, 29, 23, 0.8);
    hedge(36, 23, 52, 23, 0.8);
    hedge(13, 65, 27, 65, 0.8);
  }
  function fiskhamnen() {
    seller2(put("stall", -102.6, 162.2, 0, { txt: "fisk", c: 3112880 }, 0.3), 0.1, -0.75);
    all([["fishstack", -113.4, 160.4, 0.1], ["fishstack", -106.6, 160.2, -0.1], ["fishstack", -86, 158.4, H2], ["nethill", -97.6, 171.4, 0.4], ["nethill", -104.6, 171.8, 1.9], ["nethill", -87.2, 171.6, 0.9], ["fishrack", -114.6, 169.4, 0.1], ["boatstand", -85.4, 164.8, H2, { c: 15789280 }], ["upturned", -72.8, 175, 0.15, { c: 12075823 }], ["upturned", -72.6, 180, -0.1, { c: 3108764 }], ["trailerboat", -75, 169, 0.1, { c: 3112815 }], ["lobster", -118, 177, H2], ["cabledrum", -118.2, 165.6, 0.3, { v: 0.2 }], ["palletstack", -118.2, 152, -0.1], ["icecart", -69.6, 159, H2]]);
    all([["anchor", -72, 186, 0.3], ["gulls", -103, 200.9, 0, { w: 4 }], ["gulls", -76, 200.9, 0, { w: 3 }], ["gulls", -100, 172, 0.5, { w: 4 }]]);
    for (const x of [-112.5, -83.5, -57.5, -30.5, 14.5, 104.5]) put("lifebuoy", x, 200.9, U3, {}, 0, 1);
    for (const x of [-107.6, -80.4, -44.4, -8.6, 9.6, 45.4, 81.4]) put("ropecoil", x, 200.8, 0, {}, 0, 1);
    nail("gulls", -94.6, 236, 0.4, { w: 4, y: 0.12 });
    nail("ropecoil", -92.2, 220, 0, { y: 0.1 });
    nail("lobster", -95.2, 228, H2, { y: 0.1 });
    nail("lifebuoy", -91.7, 224, -H2, { y: 0.1 });
    nail("fishbox", -95.4, 216, 0.3, { y: 0.1 });
  }
  function containerhamnen() {
    all([["reachstacker", 79.4, 181.6, H2], ["cabledrum", 70.4, 153.6, 0, { v: 0.2 }], ["cabledrum", 70.4, 156, 0, { v: 0.9 }], ["cabledrum", 70.4, 163.6, 0.1, { v: 0.3 }], ["pipestack", 100, 183.8, 0], ["pipestack", 104.6, 184, 0.1], ["palletstack", 108.6, 178, 0.1], ["palletstack", 117.6, 165, 0.3], ["palletstack", 88.6, 184.6, 0], ["tarp", 92, 184, 0.1], ["tarp", 116.6, 152, 1.6], ["trailerboat", 70.6, 183, 0]]);
    for (const x of [47, 62, 77]) m.lights.push({ x, y: 7.5, z: 204, c: 16767392, i: 1, r: 14, k: "street" });
  }
  function bjorkby() {
    const c = { c: 16183518 };
    void c;
    for (const [x, z, r] of [[-174.4, -106.4, 0.2], [-157.6, -102.4, H2 + 0.1], [-164.6, -95.4, 0.05]]) put("longtable", x, z, r, { w: 5 });
    for (const [x, z, r, w2] of [[-166.4, -109.6, 0.05, 11], [-172.8, -100.4, 1.2, 9]]) glow(put("bunting", x, z, r, { w: w2, h: 3.3 }), 16761466, 0.6, 9, 2.8);
    all([["windmill", -205, -123, 0.9], ["runestone", -164.4, -124.6, 0.15], ["milkstand", -180.4, -110.8, U3], ["veggies", -156.6, -91.6, 0, { w: 4.4, d: 3.4 }], ["veggies", -151, -90.4, 0, { w: 3.6, d: 3.4 }], ["greenhouse", -157.2, -85.4, 0], ["scarecrow", -153.6, -86.6, 0.3], ["wheelbarrow", -153.4, -94, 0.7], ["beehives", -150.6, -83.6, 0.1, { w: 4 }], ["henhouse", -172.4, -84.2, 0.3], ["hens", -170, -81.6, 0, { w: 6, d: 2.6 }], ["outhouse", -165.4, -85.4, 0.2], ["wheelbarrow", -178, -83.4, 2.2], ["gnome", -189.8, -121.6, 0.4], ["gnome", -149.8, -128.8, 0.2], ["picnic", -199.4, -106.4, 0.9], ["grill", -145.2, -127.4, 0.4], ["cows", -188, -72.4, 0, { w: 4, d: 6.5 }], ["stump", -198.6, -130.2], ["infoboard", -168, -124.6, 0]]);
    fence("roundpole", [[-200, -81.4], [-188, -80.4], [-176, -78.6], [-176, -64], [-200, -64], [-200, -81.4]], 3);
    fence("roundpole", [[-206, -116.4], [-200.6, -119.4]], 3);
    fence("roundpole", [[-146, -92.6], [-146, -80.6], [-161, -80.6], [-161, -96]], 3);
    fence("picket", [[-184, -118.6], [-197, -115.4]], 2.6);
  }
  function tallmo() {
    all([["dalahorse", 73.4, -198.4, -H2], ["infoboard", 69.6, -193.2, -H2], ["sawbench", 30.4, -198.8, H2], ["stump", 28.6, -195.8], ["stump", 39.4, -196.4], ["tarp", 40.4, -203.6, 0.2], ["huntstand", 26.6, -212.6, -H2], ["wheelbarrow", 32.4, -196.6, 1], ["picnic", 69.6, -185.4, 0.3], ["grill", 48.6, -204.6, 0.3], ["sauna", 88.6, -213.4, -H2], ["hottub", 87.6, -208.6, 0], ["runestone", 74.6, -190, -H2], ["gnome", 70.6, -178.4, 1], ["beehives", 28.8, -178, H2, { w: 3 }], ["outhouse", 36.4, -172.6, 0.4], ["woodpile", 91.6, -215, H2], ["caravan", 52.4, -222.6, 0.5], ["mower", 71.4, -216, 0.7], ["sheep", 94, -186, 0, { w: 5, d: 4.4 }]]);
    const f = put("campfire", 84, -160.6);
    glow(f, 16747066, 1.3, 11, 0.7, "always");
    if (f) {
      put("lean", f.x + 0.2, f.z - 4.2, 0);
      put("tent", f.x - 4.6, f.z - 0.6, H2);
      put("tent", f.x + 4.6, f.z + 0.4, -H2 - 0.2);
      put("stump", f.x - 1.2, f.z + 2.6);
      put("stump", f.x + 1.6, f.z + 2.4);
      put("kayaks", f.x - 5.4, f.z - 5, 0.4);
    }
    fence("picket", [[75.6, -178.8], [75.6, -203.6], [89.4, -203.6], [89.4, -178.8]], 2.7);
    fence("roundpole", [[90.2, -192], [100, -192], [100, -179.6], [90.2, -179.6]], 3);
  }
  function ostervik() {
    const p = put("swimpool", 241.4, -51, 0.27, { w: 7, d: 4 }, 0.4, 8);
    if (p) {
      const at = (lx, lz) => [p.x + lx * Math.cos(p.r) + lz * Math.sin(p.r), p.z - lx * Math.sin(p.r) + lz * Math.cos(p.r)];
      for (const lx of [-2.4, -0.9, 0.6]) put("lounger", ...at(lx, -3.9), p.r, { c: 16052452 }, 0.1, 2);
      put("parasol", ...at(2.9, -4.2), 0.4, { c: 14715450 }, 0.1, 3);
      put("grill", ...at(-5, 2.4), 0.4);
      m.lights.push({ x: p.x, y: p.y + 0.5, z: p.z, c: 5232895, i: 0.9, r: 8, k: "street" });
    }
    all([["hottub", 236.4, -84.4, 0.4], ["evcharger", 218.8, -74, -0.6], ["evcharger", 191.6, -42.4, 0.3], ["caravan", 175.6, -62.6, 0.2], ["mower", 190.6, -63, 0.5], ["gnome", 186.4, -64.4, 0.3], ["gnome", 224.4, -84.2, 1.2], ["gnome", 201.4, -34.6, 0.4], ["sculpture", 201.6, -79.4, 0], ["scooters", 203.4, -47.4, 0.9], ["bikerow", 200.4, -60.4, 0.6], ["picnic", 211.4, -32.6, 0.2], ["grill", 205.4, -31.4, 0.2], ["parasol", 178, -50.4, 0, { c: 3967578 }], ["postbox", 206.2, -53.2, 0.9], ["infoboard", 206.6, -55.6, 0.9], ["cabledrum", 198.2, -91.6, 0.2, { v: 0.2 }], ["pipestack", 200, -95, 0.1], ["flowerbed", 184.4, -68, 0, { w: 2.2 }], ["flowerbed", 232.6, -70.4, 0, { w: 2.2 }]]);
    fence("picket", [[176.6, -71.4], [188, -66], [194, -62]], 2.6, { c: 16052454 });
    fence("picket", [[222.6, -66.4], [236.6, -69.4], [238.4, -84]], 2.6, { c: 16052454 });
    hedge(177.6, -48.6, 177.6, -66, 0.9);
    hedge(236.4, -43.4, 249, -46.8, 0.9);
    hedge(249, -46.8, 246.6, -57.4, 0.9);
    hedge(186.4, -92.6, 199, -92.6, 0.9);
  }
  function strandnas() {
    all([["smokehouse", -238, 104, 0.9], ["fishrack", -232.6, 113.8, 0.1], ["fishrack", -226.4, 116, 0.2], ["anchor", -206.4, 92.6, 0.4], ["nethill", -221.4, 114.4, 0.4], ["nethill", -209.6, 115, 1.4], ["lobster", -199.8, 113, H2], ["upturned", -214.4, 118.4, 0.3, { c: 12075823 }], ["upturned", -211.8, 119, 0.5, { c: 4164202 }], ["boatstand", -196.6, 104.6, 0.1, { c: 3108764 }], ["trailerboat", -184.8, 103.8, 0.4, { c: 15789280 }], ["ropecoil", -205, 113.6], ["picnic", -209, 98.6, 0.4], ["infoboard", -201.6, 90, 0], ["fishstack", -223, 102.6, 0.1], ["fishstack", -214.8, 102.6, 0], ["cabledrum", -195.6, 112, 0, { v: 0.2 }], ["bigrowboat", -220.6, 126.2, 2.9, { c: 14197050 }], ["bigrowboat", -226, 127.4, 3.3, { c: 3108764 }], ["gulls", -216, 124.4, 0.4, { w: 5 }], ["gulls", -234.6, 129.4, 1, { w: 4 }], ["bikerow", -243.2, 116.4, 0], ["icecart", -238.6, 117.6, 0]]);
    const B2 = [14172975, 3112880, 14722618, 3967578, 14178958, 5935022];
    for (let i = 0; i < 6; i++) put("beachhut", -258 + i * 2.7, 121, 0, { c: B2[i], v: i / 6 }, 0.1, 3);
    all([["guardtower", -247, 127.4, 0], ["kayaks", -240.4, 123, 0], ["deckchairs", -254.6, 128.2, 0.1], ["deckchairs", -251, 128.6, -0.1], ["deckchairs", -243, 128.6, 0.1], ["sandcastle", -248.8, 130.6, 0.3], ["sandcastle", -240, 130.4, 1.3], ["parasol", -253, 125.4, 0, { c: 14178958 }], ["picnic", -243.4, 119.4, 0]]);
    fence("roundpole", [[-198, 100.6], [-186, 103], [-178, 98]], 3);
  }
  function vagar2() {
    for (const v of m.villages) for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], R3 = v.r + 4, da = Math.hypot(a.x - v.x, a.z - v.z), db = Math.hypot(b.x - v.x, b.z - v.z);
      if (da > R3 === db > R3) continue;
      const s = da > R3 ? 1 : -1, L = Math.hypot(b.x - a.x, b.z - a.z), hx = s * (b.x - a.x) / L, hz = s * (b.z - a.z) / L;
      put("ortsskylt", b.x - hz * (r.w / 2 + 1.5), b.z + hx * (r.w / 2 + 1.5), Math.atan2(-hx, -hz), { txt: v.name.toUpperCase() }, 0.1, 3);
    }
    all([["vagvisare", -2.6, -63.6, 0, { txt: "TALLMO|<BJ\xD6RKBY|\xD6STERVIK" }], ["vagvisare", -96.6, -106.4, H2, { txt: "BJ\xD6RKBY|<STRANDN\xC4S" }], ["vagvisare", 97, -96.4, -H2, { txt: "\xD6STERVIK|S\xC5GEN" }], ["vagvisare", 70.2, -201.6, U3, { txt: "<FLYGF\xC4LT|STATION" }], ["vagvisare", -154.4, -116.8, H2, { txt: "STRANDN\xC4S|STATION" }], ["vagvisare", 206.4, -66.6, -H2, { txt: "<FLYGF\xC4LT|HAMN" }]]);
  }
  function taken4() {
    const T2 = (id2) => m.tak.tak.find((t) => (t.b?.id ?? t.s.key) === id2), pa = (t, typ, x, z, r = 0, o2 = {}) => push(make(typ, x, z, r, { y: takHojd(t, x, z), ...o2 })), V = 16766630, sitter = (p, lx, lz, dy = 0) => {
      const c = Math.cos(p.r), n3 = Math.sin(p.r);
      m.npcs.push({ x: p.x + lx * c + lz * n3, y: p.y + dy, z: p.z - lx * n3 + lz * c, yaw: p.r + U3, k: "ped", shell: -1, key: "sitt" });
    }, star = (t, x, z, yaw, key, dy = 0) => {
      m.npcs.push({ x, y: takHojd(t, x, z) + dy, z, yaw, k: "ped", shell: -1, key });
    }, lada3 = (t, x, z, r, k) => {
      m.loot.push({ x, y: takHojd(t, x, z), z, r, k, nb: true });
    };
    {
      const t = T2(31), d = pa(t, "tralldack", -51.2, 40.6, 0, { w: 5.2, d: 7 }), y = d.y + 0.072;
      pa(t, "parasol", -52, 38.8, 0.3, { y, c: 4165498 });
      pa(t, "lounger", -50.2, 42.4, 0.15, { y, c: 15909436 });
      pa(t, "lounger", -51.5, 42.5, -0.1, { y, c: 3112888 });
      pa(t, "grill", -53.1, 43.3, 0.4, { y });
      const s = pa(t, "stringlights", -51.2, 40.6, 0, { w: 5.3, d: 7.1, h: 3 });
      glow(s, 16766636, 0.7, 8, 2.4, "street");
      pa(t, "takhuv", -45.2, 40.2, -H2, { w: 2.4, d: 2.2, c: 14278882 });
      m.lights.push({ x: -46.7, y: t.y + 2.2, z: 40, c: V, i: 0.8, r: 6, k: "street" });
      pa(t, "planter", -53.4, 46.4, H2, {});
      pa(t, "planter", -53.4, 48.6, H2, {});
      pa(t, "veggies", -52.4, 52.2, H2, { w: 4.2, d: 2.1 });
      pa(t, "takflakt", -45, 36.2, H2, {});
      pa(t, "takror", -44.6, 53.4, 0.4);
      pa(t, "takantenn", -53.4, 34.2, 0.8);
      lada3(t, -44.6, 38.2, -H2, "crate");
      star(t, -50.4, 37.2, 1.2, "prat", 0.072);
      star(t, -51.3, 37.5, 1.2 + U3, "prat", 0.072);
    }
    {
      const t = T2(205);
      pa(t, "duvslag", -52.9, 90.2, H2);
      pa(t, "pigeons", -50.4, 90.6, 0, { w: 5, d: 1.4 });
      const k = pa(t, "takkoja", -52.4, 99.4, H2);
      m.lights.push({ x: -52, y: t.y + 1, z: 98.4, c: 16756840, i: 0.7, r: 5, k: "street" });
      const e = pa(t, "barrelfire", -49.3, 97.3);
      glow(e, 16751178, 1.3, 8, 1.2, "always");
      pa(t, "crate", -49.6, 101.2, 0.3);
      pa(t, "pallet", -50.6, 94.6, 0.2);
      lada3(t, -53.4, 96.4, H2, "weapon");
      lada3(t, -53.2, 87.4, H2, "crate");
      pa(t, "takflakt", -45.4, 92.6, H2, {});
      pa(t, "takflakt", -45.4, 95.8, H2, {});
      pa(t, "takror", -46.4, 88.6, 1.2);
      pa(t, "takantenn", -53.2, 83.4, 2.1);
      void k;
    }
    {
      const t = T2(279), d = pa(t, "tralldack", 80, 88.4, 0, { w: 10, d: 10.4 }), y = d.y + 0.072, b = pa(t, "takbar", 83.4, 88.4, -H2, { y, w: 4.2, txt: "SKYBAR" });
      seller2({ ...b, txt: "bar" }, 0, -0.16);
      for (const z of [86.9, 87.9, 88.9, 89.9]) pa(t, "stool", 81.95, z, 0, { y, c: 12597547 });
      m.lights.push({ x: 82.6, y: y + 2.2, z: 88.4, c: 16764828, i: 0.95, r: 8, k: "street" });
      for (const l of m.lights) if (l.k === "neon" && Math.abs(l.x - 77.6) < 1 && Math.abs(l.y - 27.6) < 0.5 && Math.abs(l.z - 88.4) < 9) {
        l.i *= 0.36;
        l.r *= 0.8;
      }
      const s = pa(t, "stringlights", 79.2, 88.4, 0, { w: 7.4, d: 9.6, h: 3.4 });
      glow(s, 16766636, 0.6, 10, 2.6, "street");
      const o2 = pa(t, "sofa", 79.3, 84.2, 0, { y, w: 2.2, c: 3104618 });
      pa(t, "lowtable", 79.3, 85.7, 0, { y });
      const a = pa(t, "armchair", 77.2, 85.6, H2, { y, c: 3104618 }), h = pa(t, "hightable", 78.6, 91.2, 0, { y });
      pa(t, "hottub", 76.6, 92.2, 0, { y });
      m.lights.push({ x: 76.6, y: y + 1.3, z: 92.2, c: 8050943, i: 0.25, r: 4, k: "street" });
      pa(t, "parasol", 80.6, 92, 0.2, { y, c: 15262420 });
      pa(t, "plantbig", 84.6, 84.3, 0, { y });
      pa(t, "plantbig", 84.6, 92.5, 0, { y });
      pa(t, "plantbig", 75.6, 89.2, 0, { y });
      pa(t, "takhuv", 74.1, 84.6, 0, { w: 2.2, d: 2.6, h: 2.7, c: 6253429 });
      m.lights.push({ x: 73.9, y: t.y + 2.2, z: 86.5, c: V, i: 0.8, r: 6, k: "street" });
      pa(t, "takflakt", 77.2, 82.9, 0, {});
      sitter(o2, -0.39, 0.07);
      sitter(o2, 0.39, 0.07);
      sitter(a, 0, 0.05);
      star(t, 78.1, 90.9, -1.9, "prat", 0.072);
      star(t, 79.1, 91.5, 1.3, "prat", 0.072);
      void h;
      lada3(t, 85, 86, -H2, "tech");
    }
    {
      const t = T2(291), f = pa(t, "filmduk", 77.4, 124.6, U3, {});
      m.lights.push({ x: 77.4, y: t.y + 2.6, z: 121.8, c: 16753274, i: 1.1, r: 10, k: "street" });
      pa(t, "filmprojektor", 77.4, 112.2, 0);
      m.lights.push({ x: 77.4, y: t.y + 1.4, z: 113.4, c: 14477567, i: 0.5, r: 5, k: "street" });
      const S22 = [75.2, 79.6];
      for (const [q, z] of [120, 117.6, 115.2].entries()) for (const x of S22) {
        const b = pa(t, "bench", x, z, 0);
        if ((q * 2 + (x > 77 ? 1 : 0)) % 2 === 0 || q === 1) {
          sitter(b, 0.42, 0);
          if (q !== 2) sitter(b, -0.42, 0);
        }
      }
      const s = pa(t, "stringlights", 77.4, 117.4, 0, { w: 8.6, d: 8, h: 3.3 });
      glow(s, 16763024, 0.7, 9, 2.6, "street");
      pa(t, "icecart", 71.2, 114, H2);
      pa(t, "takflakt", 86.2, 123.6, H2, {});
      pa(t, "takflakt", 86.4, 114.2, H2, {});
      pa(t, "takror", 70.8, 121.4, 0.2);
      pa(t, "takhuv", 71, 118.2, H2, { w: 2.2, d: 2, c: 11028794 });
      pa(t, "takantenn", 87, 110.2, 1);
      lada3(t, 80.4, 125.5, U3, "crate");
      void f;
    }
    {
      const t = T2(166);
      pa(t, "helipad", -95.6, 101, 0, { w: 10.4 });
      pa(t, "takhuv", -113, 95.8, H2, { w: 2.6, d: 2.8, c: 13028562 });
      m.lights.push({ x: -111.2, y: t.y + 2.2, z: 95.8, c: V, i: 0.8, r: 6, k: "street" });
      for (const [q, z] of [89.8, 91.6].entries()) pa(t, "solpanel", -98 - q * 0.6, z, 0, { w: 14 });
      for (const x of [-114, -110.8, -107.6]) pa(t, "takflakt", x, 109.6, 0, {});
      pa(t, "dish", -109.4, 104.8, -0.6);
      pa(t, "takror", -115.6, 90.4, 0.6);
      pa(t, "takantenn", -104.6, 107.4, 0.4);
      lada3(t, -115.6, 98.2, H2, "tech");
    }
    {
      const t = T2("mack");
      pa(t, "takflakt", -90.4, 61.8, 0, {});
      pa(t, "takror", -94, 62.4, 0.3);
      pa(t, "takantenn", -88.2, 58, 0.3);
      lada3(t, -98.6, 62.8, H2, "tool");
    }
    for (const [id2, L] of [[18, [["takflakt", -76.4, 28.6, H2], ["takror", -73.4, 37.4, 0.4], ["lanternin", -77, 34.4, H2]]], [440, [["vattentank", 114, 182, 0.35]]], [922, [["lanternin", 205.2, -89.65, 0], ["takflakt", 211.4, -90.6, 0]]], [107, [["takror", 75.2, 47, 0.2]]], [174, [["takflakt", -113.4, 121.2, 0], ["takflakt", -110, 121.2, 0], ["takror", -105, 118.6, 0.5]]], [181, [["takflakt", -114.4, 84.4, 0], ["takror", -107, 84.2, 0.4]]], ["skrot", [["takflakt", 112.6, 61.6, 0], ["takantenn", 107.4, 62.6, 0.2]]]]) for (const [typ, x, z, r] of L) pa(T2(id2), typ, x, z, r, {});
    for (const [id2, x, z, r, h, txt] of [[251, 32, 88.6, 0, 0.2, "bank"], [290, 76.9, 101.6, H2, 0.12, "guld"], [334, -17.6, 158, 0, 0.2, "klubb"], ["lager", 27.6, 157, 0, 0.14, "lager"], [201, -18.5, 88.2, H2, 0.2, "narlivs"], ["mack", -92.6, 58.8, -H2, 0, "mack"]]) {
      const t = T2(id2), p = pa(t, "larmskap", x, z, r, { h, txt });
      m.lights.push({ x, y: p.y + 1.7, z, c: 16730682, i: 0.5, r: 4.5, k: "street" });
    }
    for (const p of m.props) {
      const c = Math.cos(p.r), n3 = Math.sin(p.r), W = (lx, lz) => [p.x + lx * c + lz * n3, p.z - lx * n3 + lz * c];
      if (p.t === "brandstege") {
        if (p.w) {
          const [x2, z2] = W(0.6, -0.3);
          m.lights.push({ x: x2, y: p.y + 2.7, z: z2, c: V, i: 0.8, r: 6, k: "street" });
        }
        const [x, z] = W(0, 0.6);
        m.lights.push({ x, y: p.y + p.h + 0.7, z, c: 16758880, i: 0.35, r: 4, k: "street" });
      } else if (p.t === "brandtrappa") {
        for (const [i, y] of avsatser(p.h).entries()) if (i % 2 === 0) {
          const [x, z] = W(-(p.c ?? 1) * (TRAPP_L / 2 - 0.5), 0.5);
          m.lights.push({ x, y: p.y + y + 2.2, z, c: V, i: 0.75, r: 6, k: "street" });
        }
      }
    }
  }
  function infarter() {
    for (const r of m.roads) for (const e of [0, 1]) {
      const n3 = r.pts.length - 1, a = r.pts[e ? n3 : 0];
      if (r.kind !== "asphalt" || a.z < 5) continue;
      const k = Math.min(n3, 5), p = r.pts[e ? n3 - k : k], q = r.pts[e ? n3 - k + 1 : k - 1], L = Math.hypot(q.x - p.x, q.z - p.z), hx = (q.x - p.x) / L, hz = (q.z - p.z) / L;
      put("ortsskylt", p.x - hz * (r.w / 2 + 1.7), p.z + hx * (r.w / 2 + 1.7), Math.atan2(-hx, -hz), { txt: "NORRHAMN" }, 0.1, 3);
    }
  }
  function polisgarden() {
    for (const z of [94.3, 107.9]) push(make("parkruta", -73, z, H2, { w: 5.8, d: 5.4, txt: "POLIS" }));
    put("evcharger", -76.5, 94.3, H2, {}, 0.05, 1);
    put("evcharger", -76.5, 107.9, H2, {}, 0.05, 1);
    put("flowerbed", -80.6, 89.6, 0, { w: 2.4 }, 0.2, 2);
    put("flowerbed", -80.6, 104.2, 0, { w: 2.4 }, 0.2, 2);
  }
  function klader() {
    put("clothes", 45.9, 95.35, 0, { w: 1.7, v: 0.05 }, 0.1, 2);
    put("clothes", 52.6, 95.35, 0, { w: 1.4, v: 0.4, txt: "REA" }, 0.1, 2);
  }
  function folk() {
    let h = 0;
    const slump = () => hash2(++h, 4711), ny = (x, y, z, yaw, key) => {
      m.npcs.push({ x, y, z, yaw, k: "ped", shell: -1, key });
    };
    const sitt = (p, lx, lz, dx, dz) => {
      const c = Math.cos(p.r), n3 = Math.sin(p.r);
      ny(p.x + lx * c + lz * n3, p.y, p.z - lx * n3 + lz * c, Math.atan2(-(dx * c + dz * n3), dx * n3 - dz * c), "sitt");
    };
    const runtom = (p, a, r) => sitt(p, Math.sin(a) * r, Math.cos(a) * r, -Math.sin(a), -Math.cos(a));
    for (const p of m.props) {
      if (p.t === "bench") {
        if (slump() < 0.42) {
          const s = slump() < 0.5 ? 0.42 : -0.42;
          sitt(p, s, 0, 0, 1);
          if (slump() < 0.35) sitt(p, -s, 0, 0, 1);
        }
      } else if (p.t === "parasol") {
        for (let i = 0; i < 4; i++) if (slump() < 0.55) runtom(p, i * H2 + 0.5 + p.v, 0.78);
      } else if (p.t === "cafetable") {
        for (const a of [0.4, 2.6, 4.6]) if (slump() < 0.5) runtom(p, a, 0.72);
      } else if (p.t === "picnic") {
        for (const s of [1, -1]) for (const x of [-0.45, 0.45]) if (slump() < 0.4) sitt(p, x, s * 0.72, 0, -s);
      } else if (p.t === "longtable") {
        const w2 = (p.w ?? 5) / 2;
        for (const s of [1, -1]) for (let x = 0.6 - w2; x < w2 - 0.3; x += 0.85) if (slump() < 0.22) sitt(p, x, s * 0.86, 0, -s);
      }
    }
    for (const [x, z] of [[17, 112], [37.6, 109.4], [29.4, 104], [46.5, 112.6], [14.4, 62], [30, 45], [47, 115.4], [9.6, 121], [-172, -109.4], [-163, -104], [62, -189], [208.6, -57], [-207, 92], [-96, 198], [18, 197.6]]) for (let q = 0; q < 14; q++) {
      const cx = x + Math.sin(q * 2.4) * q * 0.35, cz = z + Math.cos(q * 2.4) * q * 0.35, b = new Box(cx, cz, 0.95, 0.95, 0);
      if (!Y.free(b) || S3.height(cx, cz) < 0) continue;
      Y.add(b);
      const a = slump() * U3 * 2;
      for (const s of [0.46, -0.46]) ny(cx + Math.sin(a) * s, S3.height(cx, cz), cz + Math.cos(a) * s, Math.atan2(Math.sin(a) * s, Math.cos(a) * s), "prat");
      break;
    }
    for (const [x, z, n3] of [[32, 107, 4], [31, 44, 3], [-168, -108, 3], [62, -192, 2], [206, -58, 2], [-210, 90, 2], [-88, 198, 2], [16, 197, 2]]) for (let i = 0, q = 0; i < n3 && q < 40; q++) {
      const cx = x + Math.sin(q * 2.4) * q * 0.4, cz = z + Math.cos(q * 2.4) * q * 0.4, b = new Box(cx, cz, 0.5, 0.5, 0);
      if (!Y.free(b) || S3.height(cx, cz) < 0) continue;
      Y.add(b);
      i++;
      ny(cx, S3.height(cx, cz), cz, slump() * 6, "runt");
    }
  }
}

// src/shared/world/takvag.ts
var U4 = Math.PI;
var UT = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
var STEG_UT = 0.18;
function takvag(m, laggTill) {
  const tak = [...m.buildings.map(takPa), ...m.shells.map(takPaLokal).filter((t) => !!t)], fritt = tak.map(() => []), vagar2 = [], linor = [];
  const pa = (x, z) => tak.findIndex((t) => takHojd(t, x, z) > -1e8), hojd = (x, z) => {
    const i = pa(x, z);
    return i < 0 ? 0 : takHojd(tak[i], x, z);
  };
  const fri = (i, x, z, r, b) => {
    if (i >= 0) fritt[i].push({ x, z, r, b });
  };
  const stege = (hx, hz, s, langs2, o2 = {}) => {
    const i = pa(hx, hz), t = tak[i], [nx, nz] = UT[s], B2 = t.b ?? t.s, w2 = B2.w / 2, d = B2.d / 2, vrid = t.s ? Math.abs(Math.sin(t.s.yaw)) > 0.7 : false, hw = vrid ? d : w2, hd = vrid ? w2 : d, vx = nx ? B2.x + nx * hw : langs2, vz = nz ? B2.z + nz * hd : langs2;
    const mans = t.k === "mansard", topp2 = mans ? t.y1 + 0.02 : takHojd(t, vx - nx * 0.36, vz - nz * 0.36), y0 = o2.y0 ?? 0.14, x = vx + nx * STEG_UT, z = vz + nz * STEG_UT, yaw = Math.atan2(-nx, -nz);
    const n3 = laggTill({ t: "brandstege", x, y: y0, z, r: yaw, h: topp2 - y0, w: o2.korg ?? (topp2 - y0 > 5 ? 1 : 0) });
    fri(i, vx, vz, 1.35, 0.52);
    fri(i, vx - nx * 2.4, vz - nz * 2.4, 1.1, 0);
    if ((t.k === "sadel" || t.k === "valm") && Math.abs(takLokal(t, vx, vz)[1]) > t.hd - 0.2 && !t.s) {
      const d2 = t.hd - 1.15, q = 0.75;
      laggTill({ t: "takstege", x: vx - nx * q, y: takHojd(t, vx - nx * q, vz - nz * q), z: vz - nz * q, r: yaw, d: d2, h: d2 * t.lut });
      for (let e = 1; e < t.hd; e += 0.9) fri(i, vx - nx * e, vz - nz * e, 0.35, 0);
    }
    if (mans) {
      bro(vx + nx * 0.06, vz + nz * 0.06, vx - nx * 1.3, vz - nz * 1.3, 1.3, "galler", 3, t.y1 + 0.02, t.y1 + 0.02, false);
    }
    const f = 0.75, a = [x + nx * f, y0, z + nz * f], fr = o2.fr ? pa(...o2.fr) : y0 > 1 ? pa(a[0], a[2]) : -1;
    vagar2.push({ k: "stege", fran: fr, till: i, a, b: [vx - nx * 0.45, topp2, vz - nz * 0.45], i: n3 });
    fri(fr, a[0], a[2], 1.1, 0.6);
  };
  function bro(ax, az, bx, bz, w2, slag, racke2, ya, yb, vag = true) {
    const L = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2), r = Math.atan2(bx - ax, bz - az), A = ya ?? hojd(ax, az) + 0.05, B2 = yb ?? hojd(bx, bz) + 0.05, i = pa(ax, az), j = pa(bx, bz);
    const n3 = laggTill({ t: "takbro", x: (ax + bx) / 2, y: A, z: (az + bz) / 2, r, w: w2, d: L, h: B2 - A, c: racke2, txt: slag });
    if (vag && i >= 0 && j >= 0 && i !== j) vagar2.push({ k: "bro", fran: i, till: j, a: [ax, A, az], b: [bx, B2, bz], i: n3 });
    for (let q = 0; q <= L + 0.01; q += Math.max(0.3, L / Math.ceil(L / 0.7))) {
      const x = ax + (bx - ax) * q / L, z = az + (bz - az) * q / L, y = A + (B2 - A) * q / L;
      for (const k of [i, j]) if (k >= 0) {
        const h = takHojd(tak[k], x, z);
        if (h > -1e8 && y - h < 1.9) fri(k, x, z, w2 / 2 + 0.3, y - h < 0.9 ? w2 / 2 + 0.12 : 0);
      }
    }
  }
  const trappa = (hx, hz, s, langs2, hall, topp2) => {
    const i = pa(hx, hz), b = tak[i].b, [nx, nz] = UT[s], vx = nx ? b.x + nx * b.w / 2 : langs2, vz = nz ? b.z + nz * b.d / 2 : langs2, r = Math.atan2(nx, nz), c = Math.cos(r), q = Math.sin(r), till2 = (lx, lz) => [vx + lx * c + lz * q, vz - lx * q + lz * c];
    const n3 = laggTill({ t: "brandtrappa", x: vx, y: 0.14, z: vz, r, h: topp2 - 0.14, c: hall }), e = TRAPP_L / 2 - 0.55, via = [], p = (lx, y, lz) => {
      const [x, z] = till2(lx, lz);
      via.push([x, y, z]);
    };
    p(-hall * (e + 0.75), 0.14, 1.45);
    let y0 = 0.14;
    for (const y of avsatser(topp2 - 0.14)) {
      p(-hall * e, y0, 1.45);
      p(hall * e, y + 0.14, 1.45);
      p(hall * e, y + 0.14, 0.5);
      p(-hall * e, y + 0.14, 0.5);
      y0 = y + 0.14;
    }
    const [ix, iz] = till2(-hall * e, -0.5), [gx, gz] = till2(-hall * e, 0);
    fri(i, gx, gz, 1.4, 0.55);
    vagar2.push({ k: "trappa", fran: -1, till: i, a: via[0], b: [ix, takHojd(tak[i], ix, iz), iz], i: n3, via });
  };
  const lina = (ax, az, bx, bz, o2 = {}) => {
    const i = pa(ax, az), j = pa(bx, bz), A = hojd(ax, az), B2 = o2.yb ?? hojd(bx, bz), h = o2.h ?? 2.95, L = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2), ux = (bx - ax) / L, uz = (bz - az) / L, r = Math.atan2(ux, uz), id = linor.length + 1;
    laggTill({ t: "linmast", x: ax, y: A, z: az, r, h, c: 1 });
    laggTill({ t: "linmast", x: bx, y: B2, z: bz, r: r + U4, h: 2.55, c: 0 });
    linor.push({ id, ax, ay: A + h - 0.2, az, bx, by: B2 + 2.35, bz, L, ux, uz, hang: L * 0.022 });
    for (const [k, x, z] of [[i, ax, az], [j, bx, bz]]) for (const q of [-0.9, 0, 0.9]) fri(k, x + ux * q, z + uz * q, 1, 0.8);
    for (let q = 0; q < L; q += 0.4) {
      const x = ax + ux * q, z = az + uz * q, y = linY(linor[id - 1], q) - LIN_FOT;
      for (const k of [i, j]) if (k >= 0) {
        const h2 = takHojd(tak[k], x, z);
        if (h2 > -1e8 && y - h2 < 1.3) fri(k, x, z, 0.9, y - h2 < 0.75 ? 0.6 : 0);
      }
    }
    vagar2.push({ k: "lina", fran: i, till: j, a: [ax + ux * LIN_PA, hojd(ax + ux * LIN_PA, az + uz * LIN_PA), az + uz * LIN_PA], b: [bx - ux * LIN_AV, hojd(bx - ux * LIN_AV, bz - uz * LIN_AV), bz - uz * LIN_AV], i: id });
  };
  trappa(-48.9, 44.8, "E", 47, 1, 13.59);
  stege(-15.1, 51.8, "W", 58.39);
  stege(-15.8, 27.1, "W", 31.9);
  bro(-47.2, 33.6, -47.2, 32, 1.2, "trosk", 0);
  bro(-27, 27.1, -21.1, 27.1, 0.95, "galler", 3);
  bro(-19.4, 27.3, -19.4, 38.2, 0.95, "galler", 3);
  trappa(-48.9, 92.3, "E", 86, -1, 13.59);
  stege(-15.6, 98.1, "S", -15.6);
  bro(-47.07, 102.3, -47.07, 105.98, 1.2, "galler", 3, 13.62, 13.62);
  stege(-48.9, 116.2, "N", -47.07, { y0: 13.62, fr: [-47.07, 102.3] });
  bro(-15.6, 91.8, -15.6, 97.3, 0.95, "galler", 3);
  bro(-19.7, 101.8, -19.7, 106.8, 0.7, "plank", 0);
  stege(-15.6, 121.1, "N", -15.6, { y0: 13.95 });
  stege(14.6, 88, "E", 91.2);
  stege(49.2, 88, "N", 47.47);
  bro(19, 88.3, 24.5, 88.3, 0.95, "galler", 3);
  bro(41.8, 88, 43.98, 88, 1.2, "galler", 3, 12.5, 12.5);
  stege(49.2, 88, "W", 88, { y0: 12.5, fr: [41.8, 88] });
  stege(78.8, 117.5, "N", 84.57);
  stege(78.8, 117.5, "E", 119);
  bro(72.45, 109.5, 72.45, 107.12, 1.2, "galler", 3, 9.68, 9.68);
  stege(75.3, 101.6, "S", 72.45, { y0: 9.68, fr: [72.45, 109.5] });
  bro(71.25, 97.7, 71.25, 95.22, 1, "galler", 3, 16.05, 16.05);
  stege(77.6, 88.4, "S", 71.25, { y0: 16.05 });
  trappa(-47, 150.6, "E", 145.6, -1, 10.38);
  stege(-19.6, 158, "S", -26.74);
  bro(-25, 148.2, -25, 150.7, 1.2, "trosk", 0);
  bro(-25, 163.9, -25, 170, 0.95, "galler", 3);
  bro(-40.5, 150.65, -28.9, 150.65, 1.1, "fackverk", 3);
  bro(-42.62, 158.7, -42.62, 163.48, 1.2, "galler", 3, void 0, 12.5);
  stege(-47, 174.4, "N", -42.62, { y0: 12.5, fr: [-42.62, 158.7] });
  stege(32, 157, "N", 40.5);
  stege(-102.9, 100, "W", 103.6);
  stege(-93.75, 60.4, "N", -98);
  lina(-15.1, 64.6, -15.6, 84.2);
  lina(-48.9, 107.6, -48.9, 54.6);
  lina(-15.6, 124.4, -15.6, 144.6);
  lina(73, 93.9, 44.5, 152.4, { h: 3.35 });
  lina(70.7, 85.6, 51.6, 86.6);
  lina(-11, 158, 18.6, 157.6);
  return { tak, vagar: vagar2, linor, fritt };
}
var TAKNAMN = { narlivs: "taket ovanf\xF6r N\xE4rlivs", bank: "bankens tak", guld: "guldbutikens tak", klubb: "klubbens tak", lager: "lagrets tak", mack: "mackens tak" };
function takNamn(m, i) {
  const t = m.tak.tak[i];
  if (!t) return "marken";
  const k = t.s?.key ?? m.shells.find((s) => Math.abs(s.x - t.x) < 1 && Math.abs(s.z - t.z) < 1)?.key ?? "";
  return TAKNAMN[k] ?? (t.b?.id === 279 ? "hotellets tak" : t.b?.id === 291 ? "biografens tak" : t.b?.id === 166 ? "polishusets tak" : "grannhusets tak");
}

// src/shared/world/types.ts
var GROUNDS = ["grass", "forest", "dirt", "gravel", "sand", "rock", "asphalt", "walk", "cobble", "field", "concrete"];
var GROUND_SOUND = {
  grass: "grass",
  forest: "grass",
  dirt: "dirt",
  gravel: "dirt",
  sand: "sand",
  rock: "stone",
  asphalt: "stone",
  walk: "stone",
  cobble: "stone",
  field: "dirt",
  concrete: "stone"
};

// src/shared/world/map.ts
var WATER_Y = -1.5;
var CURB = 0.14;
var CITY = { x0: -131, x1: 131, z0: 6, z1: 202 };
var QUAY_Z = 202;
var HP2 = Math.PI / 2;
var STREETS_V = [{ x: -125, w: 9 }, { x: -62, w: 10 }, { x: 0, w: 14 }, { x: 62, w: 10 }, { x: 125, w: 9 }];
var STREETS_H = [{ z: 14, w: 10 }, { z: 74, w: 10 }, { z: 134, w: 10 }, { z: 194, w: 12 }];
var SIDEWALK = 2.6;
var PALETTE = {
  plaster: [14923641, 14257770, 15258536, 13226688, 12175567, 14198176, 13605458, 15124404, 10466472],
  brick: [9389110, 8010544, 10508864, 7158324, 9721930],
  modern: [9148323, 7306376, 11844802, 5858671],
  funkis: [14273456, 13088666, 12371652, 14072224],
  falu: [9318180, 9844010, 8792609, 10501164],
  villa: [15328470, 14270586, 11057574, 12043984, 14864821],
  roofRed: [10505525, 9389104, 11557438],
  roofDark: [3883080, 4541010, 3356735, 5064256]
};
function blockRects() {
  const out = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const a = STREETS_V[i], b = STREETS_V[i + 1], c = STREETS_H[j], d = STREETS_H[j + 1];
    out.push({ x0: a.x + a.w / 2, x1: b.x - b.w / 2, z0: c.z + c.w / 2, z1: d.z - d.w / 2 });
  }
  return out;
}
var coast = (x) => {
  if (x > -139 && x < 139) return QUAY_Z;
  const n3 = noise2(x * 0.021, 3.7, 5) * 12 + noise2(x * 0.06, 9.1, 6) * 4;
  return x < 0 ? lerp(178, 132, smooth(-139, -215, x)) + n3 : lerp(182, 128, smooth(139, 260, x)) + n3;
};
var MapBuilder = class {
  constructor(seed = 20261224) {
    this.seed = seed;
    this.rng = new Rng(seed);
    const half2 = 300, step = 2, n3 = half2 * 2 / step + 1;
    this.m = {
      seed,
      half: half2,
      step,
      n: n3,
      heights: new Float32Array(n3 * n3),
      ground: new Uint8Array(0),
      gn: 0,
      roads: [],
      nav: [],
      buildings: [],
      shells: [],
      panes: [],
      doors: [],
      props: [],
      lights: [],
      signs: [],
      trees: [],
      rocks: [],
      scraps: [],
      villages: [],
      extracts: [],
      clearings: [],
      loot: [],
      cars: [],
      peds: [],
      npcs: [],
      wires: [],
      poles: [],
      heists: [],
      spawns: { police: [], crime: [] },
      cells: [],
      hq: { armory: P0(), evidence: P0(), board: P0(), garage: { ...P0(), yaw: 0 } },
      hideout: { x: 0, y: 0, z: 0, stash: P0(), bed: P0(), bench: P0() },
      dealer: P0(),
      klad: [],
      blocks: this.blocks,
      tak: { tak: [], vagar: [], linor: [], fritt: [] }
    };
  }
  seed;
  rng;
  id = 1;
  m;
  blocks = blockRects();
  build() {
    this.defineRoads();
    this.defineSites();
    this.terrain();
    this.city();
    this.villages();
    this.countryside();
    this.nature();
    this.groundTypes();
    this.navGraph();
    furnish(this.m);
    let id = 98e4;
    this.m.tak = takvag(this.m, (p) => {
      this.m.props.push({ s: 1, v: hash2(id, 77), ...p, id: id++ });
      return this.m.props.length - 1;
    });
    dress(this.m, { height: (x, z) => this.H(x, z), water: WATER_Y, streets: [...STREETS_V.map((q) => ({ x: q.x, z: (CITY.z0 + CITY.z1) / 2, hx: q.w / 2, hz: (CITY.z1 - CITY.z0) / 2 })), ...STREETS_H.map((q) => ({ x: 0, z: q.z, hx: 131, hz: q.w / 2 }))] });
    return this.m;
  }
  // ------------------------------------------------------------------ hjälpare
  H(x, z) {
    return groundHeight(this.m, x, z);
  }
  prop(t, x, z, r = 0, o2 = {}) {
    const p = { id: this.id++, t, x, y: o2.y ?? this.H(x, z), z, r, s: o2.s ?? 1, v: o2.v ?? this.rng.next(), ...o2 };
    this.m.props.push(p);
    return p;
  }
  light(x, y, z, c, i, r, k = "street") {
    this.m.lights.push({ x, y, z, c, i, r, k });
  }
  sign(x, y, z, yaw, w2, h, txt, st, c, c2 = 1118481, flick = false) {
    this.m.signs.push({ x, y, z, yaw, w: w2, h, txt, st, c, c2, flick });
    if (st !== "plate" && st !== "flat") {
      const o2 = st === "blade" ? 0 : 1.1;
      this.light(x + Math.sin(yaw) * o2, y, z + Math.cos(yaw) * o2, c, 0.55 + w2 * 0.12, 6.5 + w2 * 0.8, "neon");
    }
  }
  bld(x, z, w2, d, floors, style, o2 = {}) {
    const r = this.rng;
    const fh = o2.fh ?? (style === "modern" ? 3.5 : style === "falu" || style === "villa" || style === "boat" ? 2.7 : 3.15);
    const gh = o2.gh ?? (style === "falu" || style === "villa" || style === "boat" || style === "church" || style === "barn" ? 2.8 : 3.9);
    const pal = style === "brick" || style === "ind" ? PALETTE.brick : style === "modern" ? PALETTE.modern : style === "funkis" ? PALETTE.funkis : style === "falu" || style === "boat" || style === "barn" ? PALETTE.falu : style === "villa" ? PALETTE.villa : style === "church" ? [15789280] : PALETTE.plaster;
    const lift = o2.lift ?? 0;
    const roof = o2.roof ?? (style === "modern" || style === "funkis" || style === "ind" ? "flat" : style === "plaster" ? r.pick(["mansard", "gable", "hip", "mansard"]) : "gable");
    const b = {
      id: this.id++,
      x,
      z,
      w: w2,
      d,
      yaw: 0,
      y0: o2.y0 ?? this.H(x, z),
      lift,
      floors,
      fh,
      gh,
      h: lift > 0 ? lift + floors * fh : gh + (floors - 1) * fh,
      style,
      roof,
      ridge: o2.ridge ?? (w2 >= d ? "x" : "z"),
      tint: r.pick(pal),
      trim: style === "brick" || style === "ind" ? 3817285 : 15986662,
      roofTint: r.pick(style === "falu" || style === "boat" || style === "barn" || style === "plaster" && r.chance(0.35) ? PALETTE.roofRed : PALETTE.roofDark),
      seed: r.int(1, 1e6),
      shops: [],
      ...o2
    };
    if (o2.h !== void 0) b.h = o2.h;
    this.m.buildings.push(b);
    return b;
  }
  // ------------------------------------------------------------------ vägar & platser
  defineRoads() {
    const R3 = (kind, w2, ...p) => {
      this.m.roads.push({ kind, w: w2, pts: catmull(p, 3).map(([x, z]) => ({ x, y: 0, z })) });
    };
    R3("asphalt", 8, [0, 9], [0, -14], [-6, -42], [-10, -72]);
    R3("asphalt", 7, [-10, -72], [-48, -90], [-104, -104], [-150, -118], [-196, -112], [-226, -76], [-236, -20], [-228, 40], [-206, 82], [-168, 86], [-130, 74]);
    R3("asphalt", 7, [-10, -72], [8, -108], [34, -146], [56, -182], [66, -214], [48, -240], [2, -250], [-46, -248]);
    R3("asphalt", 7, [-10, -72], [40, -84], [104, -92], [160, -84], [206, -64], [230, -20], [218, 34], [176, 66], [130, 74]);
    R3("dirt", 5, [66, -205], [120, -212], [168, -206], [206, -190]);
    R3("dirt", 5, [214, -168], [229, -130], [221, -92], [211.5, -58.5]);
    R3("dirt", 4.5, [-46, -248], [-96, -226], [-140, -180], [-155, -140], [-158, -120.5]);
    R3("dirt", 4.5, [-104, -104], [-112, -58], [-150, -24], [-196, -8], [-233, -4]);
    R3("dirt", 4.5, [104, -92], [118, -50], [146, -18], [186, 2], [224, 14]);
  }
  defineSites() {
    const c = this.m.clearings;
    for (const [x, z, r] of [[-86, -52, 15], [-152, -196, 15], [-58, -186, 15], [118, -160, 15], [84, -34, 14], [-190, 28, 15], [160, -46, 14], [-252, -168, 14], [12, -196, 14], [150, -128, 14], [-140, -66, 14], [186, 104, 13]])
      c.push({ x, z, y: 0, r });
  }
  // ------------------------------------------------------------------ terräng
  baseHeight(x, z) {
    let h = 5 + fbm2(x * 62e-4 + 3.1, z * 62e-4 - 1.7, 4, 11) * 13 + fbm2(x * 0.021, z * 0.021, 3, 23) * 2.6;
    const e = Math.max(Math.abs(x), -z);
    h += smooth(248, 300, e) * (30 + noise2(x * 0.02, z * 0.02, 31) * 14);
    const dc = coast(x) - z;
    const shore = dc < 0 ? lerp(-1.4, -7, smooth(0, 30, -dc)) : lerp(-1.4, 1.6, smooth(0, 16, dc));
    h = lerp(shore, Math.max(h, 0.6), smooth(12, 74, dc));
    const dx = Math.max(CITY.x0 - x, 0, x - CITY.x1), dz = Math.max(CITY.z0 - z, 0, z - CITY.z1);
    const d = Math.hypot(dx, dz);
    if (z < CITY.z1) h = lerp(0, h, smooth(3, 52, d));
    return h;
  }
  terrain() {
    const { n: n3, step, half: half2, heights } = this.m;
    for (let j = 0; j < n3; j++) for (let i = 0; i < n3; i++) heights[j * n3 + i] = this.baseHeight(i * step - half2, j * step - half2);
    const acc2 = new Float32Array(n3 * n3), wgt = new Float32Array(n3 * n3);
    const stamp = (x, z, y, r0, r12) => {
      const i0 = Math.max(0, Math.floor((x - r12 + half2) / step)), i1 = Math.min(n3 - 1, Math.ceil((x + r12 + half2) / step));
      const j0 = Math.max(0, Math.floor((z - r12 + half2) / step)), j1 = Math.min(n3 - 1, Math.ceil((z + r12 + half2) / step));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i * step - half2 - x, j * step - half2 - z);
        if (d > r12) continue;
        const w2 = 1 - smooth(r0, r12, d);
        const k = j * n3 + i;
        const ww = w2 * w2 * (d < r0 ? 4 : 1);
        acc2[k] += y * ww;
        wgt[k] += ww;
        if (w2 > maxw[k]) maxw[k] = w2;
      }
    };
    const maxw = new Float32Array(n3 * n3);
    const bh = (x, z) => sampleGrid(heights, n3, step, half2, x, z);
    const flat = (x, z, r, soft, minY = 0.9) => {
      let s = 0, c = 0;
      for (let a = 0; a < 12; a++) {
        s += bh(x + Math.cos(a) * r * 0.5, z + Math.sin(a) * r * 0.5);
        c++;
      }
      const y = Math.max(s / c, minY);
      return { x, z, r, soft, y };
    };
    const flats = [];
    const V = this.m.villages;
    const addV = (key, name, x, z, r, blurb) => {
      const f = flat(x, z, r, 16);
      flats.push(f);
      V.push({ id: V.length, key, name, x, z, y: f.y, r, shell: 0, buyer: { x, z, yaw: 0 }, blurb });
    };
    addV("bjorkby", "Bj\xF6rkby", -172, -114, 33, "B\xF6nder och pension\xE4rer. \xC4lskar hembr\xE4nt, betalar hyfsat f\xF6r weed.");
    addV("tallmo", "Tallmo", 60, -196, 32, "Gruv- och skogsby. B\xE4st betalt f\xF6r weed, vill inte h\xF6ra talas om krypto.");
    addV("ostervik", "\xD6stervik", 208, -62, 31, "Pendlare och IT-folk. B\xE4st kurs p\xE5 krypto, k\xF6per st\xF6ldgods.");
    addV("strandnas", "Strandn\xE4s", -212, 84, 31, "Fiskel\xE4ge med smugglarr\xF6tter. K\xF6per allt, fr\xE5gar inget.");
    for (const c of this.m.clearings) {
      const f = flat(c.x, c.z, c.r, 10);
      c.y = f.y;
      flats.push(f);
    }
    flats.push(flat(206, -182, 24, 18));
    flats.push(flat(232, -196, 16, 14));
    flats.push(flat(180, -172, 16, 14));
    flats.push(flat(150, 52, 14, 10, 0.4));
    for (const r of this.m.roads) {
      const ys = r.pts.map((p) => {
        let y = Math.max(bh(p.x, p.z), p.z > 0 && Math.abs(p.x) < 135 ? 0 : 0.5);
        for (const f of flats) {
          const d = dist2(p.x, p.z, f.x, f.z);
          y = lerp(f.y, y, smooth(f.r * 0.8, f.r + 26, d));
        }
        const dx = Math.max(CITY.x0 - p.x, 0, p.x - CITY.x1), dz = Math.max(CITY.z0 - p.z, 0);
        return lerp(0, y, smooth(0, 26, Math.hypot(dx, dz)));
      });
      for (let it = 0; it < 26; it++) for (let i = 1; i < ys.length - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4;
      r.pts.forEach((p, i) => {
        p.y = ys[i];
      });
    }
    const ends = this.m.roads.flatMap((r) => [r.pts[0], r.pts[r.pts.length - 1]]);
    for (const r of this.m.roads) for (const e of [0, r.pts.length - 1]) {
      const p = r.pts[e];
      let best = null, bd = 9;
      for (const q of this.m.roads) {
        if (q === r) continue;
        for (const o2 of q.pts) {
          const d = dist2(o2.x, o2.z, p.x, p.z);
          if (d < bd) {
            bd = d;
            best = o2;
          }
        }
      }
      if (best && r.kind === "dirt") {
        const dy = best.y - p.y;
        for (let k = 0; k < 14; k++) {
          const o2 = r.pts[e === 0 ? k : e - k];
          if (o2) o2.y += dy * (1 - k / 14);
        }
      }
    }
    void ends;
    for (const f of flats) stamp(f.x, f.z, f.y, f.r, f.r + f.soft);
    for (const r of this.m.roads) for (const p of r.pts) stamp(p.x, p.z, p.y - 0.06, r.w * 0.5 + 1.6, r.w * 0.5 + 10);
    for (let k = 0; k < n3 * n3; k++) if (wgt[k] > 0) heights[k] = lerp(heights[k], acc2[k] / wgt[k], maxw[k]);
    const ry = 3.4;
    for (let j = 0; j < n3; j++) for (let i = 0; i < n3; i++) {
      const x = i * step - half2, z = j * step - half2, d = Math.abs(z + 268);
      if (x > -290 && x < 290) {
        const w2 = 1 - smooth(5, 15, d);
        if (w2 > 0) heights[j * n3 + i] = lerp(heights[j * n3 + i], ry, w2);
      }
    }
    for (let j = 0; j < n3; j++) for (let i = 0; i < n3; i++) {
      const x = i * step - half2, z = j * step - half2, d = Math.hypot(Math.max(CITY.x0 - x, 0, x - CITY.x1), Math.max(CITY.z0 - z, 0)), k = j * n3 + i;
      if (d < 8 && z < CITY.z1 && heights[k] > 0) heights[k] = heights[k] * smooth(1.5, 8, d);
    }
    this.m.extracts.push(
      { id: 0, key: "boat", name: "Smugglarb\xE5ten", x: 93.7, y: 0.12, z: 243, r: 5, kind: "boat", yaw: 0 },
      { id: 1, key: "train", name: "Godst\xE5get", x: -70, y: ry, z: -261, r: 6, kind: "train", yaw: 0 },
      { id: 2, key: "plane", name: "Skogsflyget", x: 206, y: this.H(206, -182), z: -182, r: 7, kind: "plane", yaw: -0.4 }
    );
  }
  // ------------------------------------------------------------------ öppna hus (skal)
  shell(kind, key, name, x, z, yaw, w2, d, h, o2) {
    const hw = w2 / 2, hd = d / 2, t = 0.3;
    const walls = [
      { x0: -hw, z0: -hd, x1: hw, z1: -hd, h, t, op: o2.N ?? [], ext: true },
      { x0: hw, z0: -hd, x1: hw, z1: hd, h, t, op: o2.E ?? [], ext: true },
      { x0: hw, z0: hd, x1: -hw, z1: hd, h, t, op: (o2.S ?? []).map((q) => ({ ...q, a: w2 - q.b, b: w2 - q.a })), ext: true },
      { x0: -hw, z0: hd, x1: -hw, z1: -hd, h, t, op: (o2.W ?? []).map((q) => ({ ...q, a: d - q.b, b: d - q.a })), ext: true },
      ...o2.inner ?? []
    ];
    const y = o2.y ?? this.H(x, z);
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const s = {
      id: this.id++,
      key,
      kind,
      name,
      x,
      z,
      y,
      yaw,
      w: w2,
      d,
      h,
      walls,
      style: o2.style ?? "plaster",
      tint: o2.tint ?? 14267004,
      trim: o2.trim ?? 15789024,
      inTint: o2.inTint ?? 14209732,
      floorMat: o2.floor ?? "tiles",
      roofed: o2.roofed ?? false,
      lights: (o2.lights ?? []).map(([lx, lz, col, i]) => {
        const [X, Z] = at(lx, lz);
        return { x: X, z: Z, c: col, i };
      })
    };
    this.m.shells.push(s);
    for (const l of s.lights) this.light(l.x, y + h - 0.7, l.z, l.c, l.i, Math.max(w2, d) * 0.62 + 2, "always");
    for (const wl of walls) {
      const L = Math.hypot(wl.x1 - wl.x0, wl.z1 - wl.z0), ux = (wl.x1 - wl.x0) / L, uz = (wl.z1 - wl.z0) / L;
      const wy = Math.atan2(-uz, ux);
      for (const q of wl.op) if (q.k === "win" || q.k === "shop") {
        const m = (q.a + q.b) / 2;
        const [X, Z] = at(wl.x0 + ux * m, wl.z0 + uz * m);
        this.m.panes.push({ id: this.m.panes.length, x: X, z: Z, y0: y + q.y0, y1: y + q.y1, hw: (q.b - q.a) / 2, yaw: yaw + wy, shell: s.id });
      }
    }
    for (const [lx, lz, ly, dw, dh, look, lock] of o2.doors ?? []) {
      const [X, Z] = at(lx, lz);
      this.m.doors.push({ id: this.m.doors.length, x: X, y, z: Z, yaw: yaw + ly, w: dw, h: dh, look, lock, shell: s.id });
    }
    const P2 = (pt2, lx, lz, r = 0, po = {}) => {
      const [X, Z] = at(lx, lz);
      return this.prop(pt2, X, Z, yaw + r, { y: y + (po.y ?? 0), ...po, ...po.y !== void 0 ? { y: y + po.y } : {} });
    };
    return { s, at, P: P2, yaw };
  }
  heist(sh, k, lx, lz, r = 1.6, key = "") {
    const [x, z] = sh.at(lx, lz);
    this.m.heists.push({ id: this.m.heists.length, key: key || `${sh.s.key}-${k}${this.m.heists.length}`, shell: sh.s.id, k, x, y: sh.s.y, z, r });
  }
  npc(sh, k, lx, lz, yaw) {
    const [x, z] = sh.at(lx, lz);
    this.m.npcs.push({ x, y: sh.s.y, z, yaw: sh.s.yaw + yaw, k, shell: sh.s.id, key: sh.s.key });
  }
  // ------------------------------------------------------------------ staden
  city() {
    const r = this.rng;
    {
      const sh = this.shell("mack", "mack", "TANKA 24", -93.75, 60.4, Math.PI, 14, 9, 4, {
        S: [o(2.6, 3.8, 0.7, 2.9, "shop"), o(6.2, 1.8, 0, 2.5, "door"), o(10.2, 4.8, 0.7, 2.9, "shop")],
        N: [o(11.6, 1.2, 0, 2.3, "door")],
        inner: [w(-7, -1.6, 7, -1.6, 4, [o(11.75, 1.2, 0, 2.3, "door")])],
        doors: [[-0.8, 4.5, 0, 1.8, 2.5, "glass", "none"], [4.6, -4.5, 0, 1.2, 2.3, "steel", "locked"], [4.75, -1.6, 0, 1.2, 2.3, "wood", "staff"]],
        style: "modern",
        tint: 15262938,
        trim: 14172975,
        inTint: 15131350,
        floor: "checker",
        roofed: true,
        lights: [[-3, 1.5, 16773336, 0.8], [3.5, 1.5, 16773336, 0.8], [0, -3.2, 16767392, 0.5]]
      });
      sh.P("counter", -4.6, 1.4, HP2, { w: 3.4, txt: "mack" });
      sh.P("cashreg", -4.5, 1.1, -HP2, { y: 1.02 });
      sh.P("shelf", 1.6, 1.4, 0, { w: 3 });
      sh.P("shelf", 1.6, -0.2, 0, { w: 3 });
      sh.P("fridge", 6.4, 1.6, -HP2, { w: 3 });
      sh.P("coffee", -6.5, 3.6, HP2);
      sh.P("safe", -5.8, -3.6, 0);
      sh.P("crate", 1.5, -3.6, 0.2);
      sh.P("crate", 2.6, -3.7, -0.1);
      sh.P("box", 6, -2.6, 0.3);
      this.npc(sh, "clerk", -5.7, 1.4, -HP2);
      this.heist(sh, "register", -4.5, 1.2);
      this.heist(sh, "safe", -5.6, -2.8);
      this.sign(-93.75, 3.85, 55.5, Math.PI, 7, 1.1, "TANKA 24", "box", 16730670, 16777215);
      this.prop("canopy", -93.75, 40, 0, { w: 20, d: 10, h: 5.2 });
      for (const px of [-100, -87.5]) for (const pz of [38, 42.4]) this.prop("pump", px, pz, 0);
      for (const px of [-99, -88.5]) this.light(px, 4.7, 40, 15398143, 1.35, 11, "always");
      this.prop("totem", -115, 24.5, HP2, { txt: "TANKA" });
      this.light(-115, 5, 25.5, 16734778, 0.9, 9, "neon");
      this.bld(-76, 33, 9, 17, 1, "ind", { h: 4.6, roof: "flat", tint: 12174540, name: "Biltv\xE4tt", y0: CURB });
      this.sign(-80.6, 3.6, 33, -HP2, 5, 1, "BILTV\xC4TT", "box", 4176127, 16777215);
      this.prop("dumpster", -111, 62, 0);
      this.prop("dumpster", -108.6, 62.2, 0.1);
      this.prop("pallet", -82, 63.4, 0.2);
      this.prop("tires", -72.5, 62, 0);
      this.prop("tires", -74.3, 62.9, 0.7);
      this.prop("fence", -93.75, 66, 0, { w: 46, h: 2 });
      this.prop("vending", -101.9, 55.3, Math.PI);
      this.prop("airpump", -84.9, 53, 0);
      this.m.loot.push({ x: -111, y: CURB, z: 60.6, r: 0, k: "trash" }, { x: -72, y: CURB, z: 45, r: 0.4, k: "tool" });
      this.m.cars.push({ x: -100, z: 34.6, yaw: HP2, k: "sedan" }, { x: -73.5, z: 52, yaw: 0, k: "van" });
      this.billboard(-116, 48, HP2, "NATTRABATT", 16756768);
    }
    {
      this.bld(-47.2, 27.1, 14.4, 11, 4, "plaster", { shops: [S2("N", 1.5, 7, "cafe", "CAF\xC9 GRAND", 16761963), S2("N", 8.2, 13, "shop", "KEMTV\xC4TT", 8380671)] });
      this.bld(-33, 27.1, 14, 11, 5, "plaster", { shops: [S2("N", 1, 6.6, "shop", "BINGO", 16732064), S2("N", 7.6, 13, "shop", "TOBAK", 5767066)] });
      this.bld(-15.8, 27.1, 12.4, 11, 4, "brick", { shops: [S2("E", 1.2, 9.6, "shop", "BLOMMOR", 16744368), S2("N", 2, 10, "shop", "GRILL", 16747068)] });
      this.bld(-48.9, 44.8, 11, 24, 4, "funkis", { roof: "flat" });
      this.bld(-15.1, 51.8, 11, 29, 5, "plaster", { shops: [S2("E", 2, 9, "shop", "CYKLAR", 8376575), S2("E", 11, 18, "shop", "SKIVOR", 13073407), S2("E", 20, 27, "shop", "KEBAB", 16753980)] });
      this.prop("swing", -31, 47, 0.3);
      this.prop("sandbox", -26, 52, 0);
      this.prop("bench", -36, 50, HP2);
      this.prop("bench", -31, 41, 0);
      this.prop("dumpster", -41, 36, HP2);
      this.prop("dumpster", -41, 38.4, HP2);
      this.prop("laundry", -36.5, 57.5, 0.2);
      this.prop("bikerack", -23, 38, HP2);
      this.prop("bush", -38, 44);
      this.prop("bush", -24, 57);
      this.prop("tree_city", -29, 58, 0);
      this.prop("tree_city", -36, 43.6, 0, { s: 0.85 });
      this.prop("wall", -32, 65.6, 0, { w: 20, h: 1.2 });
      this.prop("lamp_park", -29, 49.5);
      this.prop("hoop", -40, 62, -HP2);
      this.prop("ac", -42.9, 41.2, HP2, { y: 3 });
      this.prop("ac", -21.2, 45, -HP2, { y: 5.4 });
      this.m.loot.push({ x: -41, y: CURB, z: 39.9, r: 0, k: "trash" }, { x: -22, y: CURB, z: 63.5, r: 0, k: "crate" });
      this.m.cars.push({ x: -27.5, z: 62.2, yaw: HP2, k: "hatch" });
    }
    {
      const cx = 32, cz = 44;
      this.prop("pavilion", cx, cz, 0);
      this.light(cx, 3.4, cz, 16761466, 1.3, 10, "street");
      this.prop("statue", 47.5, 28.5, -0.6);
      this.prop("fountain", 18, 28, 0, { s: 0.7 });
      this.kiosk(15.5, 60, HP2 * 0.5, "KORV", 16757050);
      for (const [x, z] of [[13, 24], [24, 23.5], [38, 23.8], [53, 36], [52, 49], [50, 62], [38, 64], [25, 62.5], [12, 50], [12.5, 38], [24, 35], [41, 53], [43, 36], [22, 53]]) this.prop("tree_city", x + r.range(-1, 1), z + r.range(-1, 1), 0, { s: r.range(0.85, 1.25) });
      for (const [x, z, a] of [[26, 41, HP2], [38, 47, -HP2], [32, 37.5, 0], [30, 51, Math.PI], [19, 33, 0.4]]) this.prop("bench", x, z, a);
      for (const [x, z] of [[22, 44], [42, 44], [32, 32], [32, 56], [14, 30], [50, 56]]) this.prop("lamp_park", x, z);
      for (let i = 0; i < 16; i++) this.prop("bush", r.chance(0.5) ? r.pick([11.2, 53]) + r.range(-0.6, 0.6) : r.range(12, 52), r.chance(0.5) ? r.pick([22.6, 65.2]) + r.range(-0.4, 0.4) : r.range(24, 64), 0, { s: r.range(0.7, 1.2) });
      this.m.loot.push({ x: 40, y: CURB, z: 60, r: 0.5, k: "trash" });
    }
    {
      this.prop("fence", 80, 22.4, 0, { w: 20, h: 2.4 });
      this.prop("fence", 70.2, 37, HP2, { w: 29, h: 2.4 });
      this.prop("fence", 90, 37, HP2, { w: 29, h: 2.4 });
      this.prop("fence", 75, 51.6, 0, { w: 9, h: 2.4 });
      this.prop("fence", 87.5, 51.6, 0, { w: 5, h: 2.4 });
      for (const [x, z] of [[76, 29], [84, 29], [76, 38], [84, 38]]) this.prop("transformer", x, z, 0);
      for (const z of [25.5, 33.5, 42.5]) this.prop("gantry", 80, z, 0, { w: 16 });
      this.bld(76, 47.4, 7, 5, 1, "ind", { h: 3.2, roof: "flat", tint: 10134437, y0: CURB, name: "St\xE4llverk" });
      this.sign(80, 2, 22.2, Math.PI, 2.2, 0.8, "LIVSFARA", "plate", 16765498);
      this.light(80, 5, 37, 12574975, 0.8, 13, "street");
      this.prop("corr", 104.5, 22.4, 0, { w: 27, h: 2.6 });
      this.prop("corr", 117.6, 44, HP2, { w: 43, h: 2.6 });
      this.prop("corr", 91.5, 33, HP2, { w: 21, h: 2.6 });
      this.prop("corr", 91.5, 60, HP2, { w: 12, h: 2.6 });
      const sh = this.shell("skrot", "skrot", "Rostigs Skrot", 110.8, 61.2, Math.PI, 10, 7, 3.4, {
        S: [o(2.2, 2.6, 0.9, 2.3, "win"), o(6.4, 1.5, 0, 2.3, "door")],
        doors: [[1.4, 3.5, 0, 1.5, 2.3, "steel", "none"]],
        style: "ind",
        tint: 8161926,
        trim: 3949125,
        inTint: 10196100,
        floor: "concrete",
        roofed: true,
        lights: [[0, 0.5, 16768178, 0.8]]
      });
      sh.P("counter", 0, -0.6, 0, { w: 5 });
      sh.P("gunrack", -1.5, -3.2, 0);
      sh.P("crate", 4, -2.4, 0.2);
      sh.P("crate", 4.1, -2.5, 0.5, { y: 1 });
      sh.P("box", -4.2, 1.8, 0.1);
      sh.P("toolrack", 2, -3.25, 0);
      this.npc(sh, "dealer", 0, -1.9, Math.PI);
      const [dx, dz] = sh.at(0, 0.7);
      this.m.dealer = { x: dx, y: sh.s.y, z: dz };
      this.sign(110.8, 3.1, 57.55, Math.PI, 4.2, 0.9, "ROSTIGS SKROT", "flat", 16758858);
      for (const [x, z, a, n3] of [[96, 27, 0.2, 3], [101.5, 26.5, -0.1, 2], [107, 27.2, 0.1, 3], [113.5, 30, 1.4, 2], [114, 38, 1.6, 3], [96, 36, 1.5, 2], [103, 37.5, 0.4, 1], [114, 47, 1.5, 2], [95.4, 57, 0.1, 2]]) this.prop("wrecks", x, z, a, { h: n3 });
      this.prop("magnetcrane", 105, 45, 0.6);
      this.prop("tires", 99, 63, 0);
      this.prop("tires", 97, 62, 1);
      this.prop("scrapheap", 107.5, 33.8, 0);
      this.prop("scrapheap", 99, 47.5, 1.2);
      this.light(100, 6, 52, 16754002, 1.1, 14, "street");
      this.prop("lamp", 100, 53.5, 0, { v: 0.1 });
      this.m.scraps.push(...[[107.5, 36.6], [101.4, 47.8], [98.8, 41], [111, 43], [93.6, 50]].map(([x, z]) => ({ id: this.id++, x, y: CURB, z, r: r.range(0, 6) })));
      this.m.loot.push({ x: 116, y: CURB, z: 54, r: -HP2, k: "tool" }, { x: 93.4, y: CURB, z: 30, r: HP2, k: "tool" }, { x: 87, y: CURB, z: 48.6, r: 0, k: "tech" });
    }
    this.policeBlock();
    {
      const live = this.shell("narlivs", "narlivs", "N\xC4RLIVS", -15.6, 87.6, HP2, 12, 12, 3.9, {
        S: [o(2.7, 3.8, 0.55, 2.9, "shop"), o(6, 1.7, 0, 2.5, "door"), o(9.3, 3.8, 0.55, 2.9, "shop")],
        N: [o(9.4, 1.2, 0, 2.3, "door")],
        inner: [w(-6, -2.3, 6, -2.3, 3.9, [o(9.3, 1.2, 0, 2.3, "door")])],
        doors: [[0, 6, 0, 1.7, 2.5, "glass", "none"], [3.4, -6, 0, 1.2, 2.3, "steel", "locked"], [3.3, -2.3, 0, 1.2, 2.3, "wood", "staff"]],
        tint: 14729354,
        inTint: 15328468,
        floor: "checker",
        lights: [[-2.5, 2, 16055295, 0.82], [2.8, 2, 16055295, 0.82], [0, -4.2, 16767392, 0.5]]
      });
      live.P("counter", -4.1, 2.6, HP2, { w: 3.6 });
      live.P("cashreg", -4, 2.2, -HP2, { y: 1.02 });
      live.P("shelf", 1.4, 3.4, 0, { w: 4 });
      live.P("shelf", 1.4, 0.9, 0, { w: 4 });
      live.P("fridge", 5.5, 1.6, -HP2, { w: 5 });
      live.P("candy", -4.4, -1.1, 0.2);
      live.P("safe", -5, -5.2, 0);
      live.P("crate", -1.5, -5, 0);
      live.P("box", -0.2, -5.1, 0.3);
      live.P("box", -0.1, -5, 0.1, { y: 0.55 });
      live.P("crate", 5, -4.6, 0.1);
      this.npc(live, "clerk", -5.2, 2.6, -HP2);
      this.heist(live, "register", -4, 2.3);
      this.heist(live, "safe", -4.8, -4.4);
      this.bld(-15.6, 87.6, 12, 12, 3, "plaster", { lift: 3.9, tint: 14729354, roof: "mansard" });
      this.sign(-9.35, 3.4, 87.6, HP2, 6.4, 0.95, "N\xC4RLIVS", "box", 3526783, 16777215);
      this.sign(-8.7, 5.6, 92.6, 0, 1.1, 2.6, "24H", "blade", 4063138);
      this.bld(-15.6, 98.1, 12, 9, 4, "brick", { shops: [S2("E", 0.8, 8.2, "tattoo", "BL\xC4CK & N\xC5L", 16724821)] });
      this.sign(-8.6, 6.4, 96, 0, 1.4, 4.4, "TATUERING", "blade", 16723311, 1118481, true);
      this.bld(-15.6, 110.9, 12, 9.8, 4, "plaster", { shops: [S2("E", 0.8, 5, "pizza", "PIZZERIA ROMA", 16734780), S2("E", 5.4, 9.2, "bar", "KARAOKE", 13134847)] });
      this.bld(-15.6, 121.1, 12, 10.6, 5, "plaster", { shops: [S2("E", 0.8, 5.2, "pawn", "PANTBANKEN", 16765514), S2("E", 5.8, 10, "barber", "FRIS\xD6R", 7330047), S2("S", 2, 10, "shop", "APOTEK", 5111688)] });
      this.bld(-48.9, 92.3, 11, 21.4, 4, "funkis", { roof: "flat", shops: [S2("W", 2, 9, "shop", "LIVS", 16751178), S2("W", 12, 19, "shop", "TV & RADIO", 6469375)] });
      this.bld(-48.9, 116.2, 11, 20.4, 5, "plaster", { shops: [S2("W", 2, 9, "bar", "KVARTERSKROG", 16756832), S2("S", 1.5, 9.5, "shop", "SOLARIUM", 16743381)] });
      for (const [x, z, a] of [[-24.3, 84.5, HP2], [-24.3, 87, HP2], [-41, 99, -HP2], [-41, 113, -HP2], [-24.2, 118, HP2]]) this.prop("dumpster", x, z, a);
      this.prop("trashbags", -25, 89.6);
      this.prop("trashbags", -40.6, 101.4);
      this.prop("trashbags", -24.6, 115.6);
      this.prop("pallet", -39.8, 117.5, 0.4);
      this.prop("crate", -26, 100, 0.3);
      this.prop("crate", -26.4, 100.9, 1, { s: 0.8 });
      this.prop("hoop", -33, 125, Math.PI);
      this.prop("couch", -36, 95, 0.8);
      this.prop("barrelfire", -34, 97.6);
      this.light(-34, 1.6, 97.6, 16742954, 1.4, 8, "always");
      this.prop("ac", -43.1, 97.6, HP2, { y: 5.6 });
      this.prop("ac", -21.3, 107.6, -HP2, { y: 6.4 });
      this.prop("ac", -21.3, 99.5, -HP2, { y: 3.2 });
      this.prop("ac", -21.3, 119.5, -HP2, { y: 4.6 });
      this.prop("ac", -43.1, 108.8, HP2, { y: 3.4 });
      this.light(-23, 3.6, 104.3, 16752474, 0.9, 9, "street");
      this.prop("walllamp", -21.5, 102.4, -HP2, { y: 3.4 });
      this.light(-42, 3.6, 104.4, 8378623, 0.8, 9, "street");
      this.prop("walllamp", -43.3, 103.4, HP2, { y: 3.4 });
      this.prop("graffiti", -21.55, 90, -HP2, { y: 1.5, w: 5, h: 2.2 });
      this.prop("graffiti", -43.35, 93.4, HP2, { y: 1.5, w: 6, h: 2.4 });
      this.prop("graffiti", -43.35, 119, HP2, { y: 1.5, w: 5, h: 2.2 });
      this.m.loot.push({ x: -24.2, y: CURB, z: 82.6, r: HP2, k: "trash" }, { x: -41.2, y: CURB, z: 111, r: -HP2, k: "trash" }, { x: -24, y: CURB, z: 121, r: HP2, k: "crate" }, { x: -33, y: CURB, z: 121.8, r: 0, k: "tool" });
      this.m.cars.push({ x: -31.5, z: 106.6, yaw: 0, k: "hatch" });
    }
    {
      const b = this.shell("bank", "bank", "NORRHAMNS SPARBANK", 32, 88.6, 0, 22, 14, 5.2, {
        S: [o(3.2, 2.6, 1, 3.6, "win"), o(7, 2.6, 1, 3.6, "win"), o(11, 2.4, 0, 2.9, "door"), o(15, 2.6, 1, 3.6, "win"), o(18.8, 2.6, 1, 3.6, "win")],
        N: [o(19.4, 1.2, 0, 2.3, "door")],
        inner: [w(-11, -1.4, 11, -1.4, 5.2, [o(5.2, 2.2, 0, 2.7, "door"), o(12.6, 1.2, 0, 2.3, "door"), o(18.6, 1.2, 0, 2.3, "door")]), w(-2, -7, -2, -1.4, 5.2, []), w(4.4, -7, 4.4, -1.4, 5.2, [])],
        doors: [[0, 7, 0, 2.4, 2.9, "glass", "none"], [8.4, -7, 0, 1.2, 2.3, "steel", "locked"], [-5.8, -1.4, 0, 2.2, 2.7, "vault", "vault"], [1.6, -1.4, 0, 1.2, 2.3, "wood", "staff"], [7.6, -1.4, 0, 1.2, 2.3, "steel", "staff"]],
        tint: 13218958,
        inTint: 13616040,
        floor: "marble",
        lights: [[-6, 2.6, 16769712, 1.15], [6, 2.6, 16769712, 1.15], [-6.4, -4.2, 14676223, 0.8], [1.2, -4.2, 16769712, 0.7], [7.6, -4.2, 16769712, 0.7]]
      });
      b.P("teller", -4.5, 1.2, 0, { w: 9 });
      b.P("teller", 5.4, 1.2, 0, { w: 6 });
      for (const x of [-8, -3.4, 3.4, 8]) b.P("column", x, 4.3, 0, { h: 5.2 });
      b.P("desk", 1.2, -4.8, 0);
      b.P("desk", 7.6, -5, 0);
      b.P("plant", -10.2, 6, 0);
      b.P("plant", 10.2, 6, 0);
      b.P("ropes", -2, 3.6, 0);
      b.P("atm", 9.9, 1.4, -HP2);
      b.P("atm", 9.9, 2.8, -HP2);
      b.P("safe", 10, -6.2, 0);
      b.P("goldrack", -10.36, -4.4, HP2);
      b.P("goldrack", -6.4, -6.36, 0);
      b.P("deposit", -2.18, -4.1, -HP2, { w: 3.6, h: 2.6 });
      b.P("cashtrolley", -6.4, -3.4, 0.3);
      b.P("valvhylla", -10.42, -5.98, HP2, { w: 1.2 });
      this.npc(b, "clerk", -5.5, 0.3, 0);
      this.npc(b, "clerk", 4.8, 0.3, 0);
      this.npc(b, "guard", 9.4, 4.8, HP2 * 0.7);
      this.heist(b, "register", -5.25, 1.03);
      this.heist(b, "register", 4.65, 1.03);
      this.heist(b, "vault", -6.4, -4.2, 2.4);
      this.heist(b, "goldrack", -9, -4.4);
      this.heist(b, "goldrack", -6.4, -5.6);
      this.heist(b, "safe", 9.6, -5.3);
      this.bld(32, 88.6, 22, 14, 2, "plaster", { lift: 5.2, tint: 13218958, roof: "hip", roofTint: 6262655, seed: 77 });
      this.sign(32, 4.6, 95.95, 0, 10, 0.8, "NORRHAMNS SPARBANK", "plate", 15254634);
      this.sign(32, 12.6, 95.9, 0, 3.6, 1.5, "BANK", "neon", 16765010);
      this.bld(14.6, 88, 10, 12.8, 4, "plaster", { shops: [S2("S", 1, 9, "cafe", "KONDITORI", 16758482), S2("W", 2, 11, "shop", "BOKHANDEL", 10477823)] });
      this.bld(49.2, 88, 10.4, 12.8, 5, "plaster", { shops: [S2("S", 1, 9.4, "shop", "KL\xC4DER", 16740303), S2("E", 2, 11, "shop", "UR & GULD", 16766826)] });
      this.m.klad.push({ x: 49.2, y: CURB, z: 94.5, t: 1, n: "Kl\xE4dbutiken", pris: KLADPRIS, v: 1 });
      this.prop("fountain", 32, 112.5, 0, { s: 1.15 });
      this.light(32, 1.4, 112.5, 7330047, 1.1, 9, "neon");
      for (const [x, z, a] of [[25, 107, 0.7], [39, 107, -0.7], [25, 118, 2.4], [39, 118, -2.4]]) this.prop("bench", x, z, a);
      for (const [x, z] of [[14, 102], [50, 102], [14, 122.5], [50, 122.5], [32, 124]]) {
        this.prop("tree_city", x, z, 0, { s: 0.8 });
        this.prop("treebox", x, z);
      }
      for (const [x, z] of [[21, 104], [43, 104], [21, 121], [43, 121]]) this.prop("lamp_park", x, z);
      for (const [x, z] of [[14, 97.6], [17.5, 98.6], [12.8, 100]]) this.prop("cafetable", x, z, r.range(0, 3));
      this.kiosk(48, 113, -HP2, "MUNKAR", 16743096);
      this.prop("foodtruck", 14.5, 113.5, 0.15);
      this.light(16.5, 2.4, 113.5, 16764794, 1.2, 8, "street");
      this.prop("stringlights", 32, 112, 0, { w: 30, d: 20, h: 5.2 });
      this.m.loot.push({ x: 49.6, y: CURB, z: 125.4, r: 0, k: "trash" });
    }
    {
      this.bld(77.6, 88.4, 16, 13.6, 8, "modern", { roof: "flat", fh: 3.2, tint: 5596015, shops: [S2("W", 2, 11.6, "hotel", "HOTELL NORR", 16727423), S2("N", 2, 14, "shop", "LOBBYBAR", 6279423)] });
      this.sign(68.9, 17, 92, 0, 2, 11, "HOTELL", "blade", 16723828);
      this.sign(77.6, 27.6, 95.4, 0, 9, 2, "HOTELL NORR", "neon", 16730758);
      this.sign(77.6, 27.6, 81.4, Math.PI, 9, 2, "HOTELL NORR", "neon", 16730758);
      const g = this.shell("guld", "guld", "GULDSMEDEN", 75.3, 101.6, -HP2, 11, 11.4, 3.9, {
        S: [o(2.5, 3.4, 0.6, 3, "shop"), o(5.5, 1.6, 0, 2.5, "door"), o(8.5, 3.4, 0.6, 3, "shop")],
        N: [o(8.6, 1.2, 0, 2.3, "door")],
        inner: [w(-5.5, -2.3, 5.5, -2.3, 3.9, [o(8.6, 1.2, 0, 2.3, "door")])],
        doors: [[0, 5.7, 0, 1.6, 2.5, "glass", "none"], [3.1, -5.7, 0, 1.2, 2.3, "steel", "locked"], [3.1, -2.3, 0, 1.2, 2.3, "steel", "staff"]],
        style: "plaster",
        tint: 10466472,
        inTint: 4608090,
        floor: "carpet",
        lights: [[-2.6, 2, 16773840, 1.25], [2.6, 2, 16773840, 1.25], [0, -4.2, 16769712, 0.6]]
      });
      for (const [x, z, a] of [[-4.6, 3, HP2], [-4.6, 0.6, HP2], [4.6, 3, -HP2], [4.6, 0.6, -HP2], [0, 1.6, 0]]) {
        g.P("display", x, z, a);
        this.heist(g, "display", x * 0.86, z, 1.5);
      }
      g.P("counter", 0, -0.7, 0, { w: 3, txt: "fin" });
      g.P("safe", -4.4, -5, 0);
      g.P("desk", -0.8, -4.6, 0);
      g.P("plant", 4.8, 5, 0);
      this.npc(g, "clerk", 0, -1.6, 0);
      this.heist(g, "safe", -4.2, -4.2);
      this.bld(75.3, 101.6, 11.4, 11, 3, "plaster", { lift: 3.9, tint: 10466472, roof: "mansard" });
      this.sign(69.3, 3.45, 101.6, -HP2, 6, 0.85, "GULDSMEDEN", "plate", 16766842);
      this.sign(68.6, 6.6, 104.6, 0, 1.5, 2.2, "GULD", "blade", 16762944);
      this.bld(78.8, 117.5, 18.4, 17.6, 2, "funkis", { roof: "flat", gh: 5, fh: 4.4, tint: 12081738, shops: [S2("W", 1.4, 16, "cinema", "BIO SAGA", 16769130), S2("S", 2, 9, "shop", "GODIS", 16743381)] });
      this.sign(68.7, 9.9, 117.5, 0, 2, 7.4, "BIO", "blade", 16765500);
      this.sign(68.9, 5.15, 117.5, -HP2, 12, 1.6, "IKV\xC4LL: RAZZIA", "box", 16773836, 2102544);
      this.sign(78.8, 10.6, 126.6, 0, 7, 1.8, "SAGA", "script", 16734794);
      this.prop("parkdeck", 105, 104, 0, { w: 24, d: 40, h: 3.3 });
      for (const z of [90, 100, 110, 120]) this.light(105, 2.9, z, 14217471, 0.75, 9, "always");
      this.light(97, 7.5, 95, 16761466, 0.9, 12, "street");
      this.light(113, 7.5, 113, 16761466, 0.9, 12, "street");
      this.sign(92.6, 4.4, 104, -HP2, 3.4, 1.4, "P-HUS", "box", 4164607, 16777215);
      this.m.loot.push({ x: 115.8, y: CURB, z: 86, r: -HP2, k: "crate" }, { x: 94.5, y: CURB + 3.3, z: 122, r: 0, k: "tool" }, { x: 88.8, y: CURB, z: 97, r: HP2, k: "trash" });
      this.m.cars.push({ x: 110.5, z: 98, yaw: HP2, k: "sport", lock: true }, { x: 99.5, z: 108, yaw: -HP2, k: "sedan" }, { x: 110.5, z: 115, yaw: HP2, k: "wagon" });
      for (const [x, z, a] of [[90.4, 85, 0], [90.4, 106, 0], [90.4, 122, 0]]) this.prop("dumpster", x - 1.2, z, HP2 + a);
    }
    this.harbour();
    this.streetFurniture();
  }
  kiosk(x, z, yaw, txt, c) {
    this.prop("kiosk", x, z, yaw, { txt, c });
    this.sign(x + Math.sin(yaw) * 1.45, this.H(x, z) + 2.75, z + Math.cos(yaw) * 1.45, yaw, 2.4, 0.7, txt, "neon", c);
    this.light(x + Math.sin(yaw) * 1.6, 2, z + Math.cos(yaw) * 1.6, 16769712, 1, 6, "street");
  }
  billboard(x, z, yaw, txt, c) {
    this.prop("billboard", x, z, yaw, { txt, c });
    this.light(x + Math.sin(yaw) * 2, 6.4, z + Math.cos(yaw) * 2, 16777215, 0.9, 9, "neon");
  }
  policeBlock() {
    const r = this.rng;
    const p = this.shell("polis", "polis", "POLISHUSET", -102.9, 100, HP2, 24, 30, 4.2, {
      S: [o(3, 3.6, 0.8, 3.2, "win"), o(7.6, 3.6, 0.8, 3.2, "win"), o(12, 3, 0, 2.8, "door"), o(16.4, 3.6, 0.8, 3.2, "win"), o(21, 3.6, 0.8, 3.2, "win")],
      E: [o(24, 5, 1, 2.8, "win"), o(15, 4, 1.2, 2.6, "win")],
      W: [o(24, 5, 1, 2.8, "win")],
      N: [o(12, 1.6, 0, 2.4, "door")],
      inner: [
        w(-12, 5, 12, 5, 4.2, [o(12, 2.4, 0, 2.6, "gap")]),
        w(-1.7, 5, -1.7, -15, 4.2, [o(4.5, 1.5, 0, 2.4, "door"), o(14, 1.5, 0, 2.4, "door")]),
        w(1.7, 5, 1.7, -15, 4.2, [o(4.5, 1.5, 0, 2.4, "gap"), o(11.6, 1.3, 0, 2.4, "bars"), o(17, 1.3, 0, 2.4, "bars")]),
        w(-12, -4, -1.7, -4, 4.2, []),
        w(1.7, -4, 12, -4, 4.2, []),
        w(1.7, -9.4, 12, -9.4, 4.2, [])
      ],
      doors: [[0, 15, 0, 3, 2.8, "glass", "none"], [0, -15, 0, 1.6, 2.4, "steel", "police"], [-1.7, 0.5, HP2, 1.5, 2.4, "steel", "police"], [-1.7, -9, HP2, 1.5, 2.4, "vault", "police"], [1.7, -6.6, HP2, 1.3, 2.4, "bars", "cell"], [1.7, -12, HP2, 1.3, 2.4, "bars", "cell"]],
      style: "modern",
      tint: 7176082,
      trim: 15265266,
      inTint: 11187903,
      floor: "tiles",
      lights: [[-6, 10, 15003903, 0.85], [6, 10, 15003903, 0.85], [0, 0, 15003903, 0.6], [0, -10, 15003903, 0.6], [-7, 0.5, 15003903, 0.8], [-7, -9.5, 16770752, 0.8], [7, 0.5, 16773340, 0.8], [7, -6.8, 13624575, 0.6], [7, -12.2, 13624575, 0.6]]
    });
    p.P("reception", 0, 8, 0, { w: 5 });
    p.P("waitbench", -9, 13.6, Math.PI, { w: 4 });
    p.P("waitbench", 9, 13.6, Math.PI, { w: 4 });
    p.P("plant", -11, 6.2);
    p.P("plant", 11, 6.2);
    p.P("flag", -3.6, 6.4, 0);
    p.P("gunrack", -11.6, 2.6, HP2);
    p.P("gunrack", -11.6, -0.6, HP2);
    p.P("lockers", -6, -3.6, 0, { w: 6 });
    p.P("gunbench", -6.4, 0.8, 0);
    p.P("shieldrack", -3.6, 4.5, Math.PI);
    p.P("evshelf", -11.4, -7, HP2, { w: 4 });
    p.P("evshelf", -11.4, -12, HP2, { w: 4 });
    p.P("evshelf", -7, -14.4, 0, { w: 5 });
    p.P("counter", -4.4, -6.2, 0, { w: 3, txt: "sl\xE4t" });
    p.P("evcrate", -6, -10, 0.3);
    p.P("caseboard", 11.7, 0.5, -HP2);
    p.P("table", 6, 0.6, 0, { w: 3.6 });
    p.P("chair", 4.8, 1.55, Math.PI + 0.2);
    p.P("chair", 7, 1.6, Math.PI - 0.25);
    p.P("desk", 4.2, -2.9, 0);
    p.P("coffee", 11.4, 4.3, -HP2);
    p.P("bunk", 11.2, -5.4, -HP2);
    p.P("bunk", 11.2, -13.6, -HP2);
    p.P("toilet", 10.8, -8.6, -HP2);
    p.P("toilet", 10.8, -10.4, -HP2);
    this.npc(p, "desk", 0, 7, 0);
    this.bld(-102.9, 100, 30, 24, 3, "modern", { lift: 4.2, tint: 7176082, roof: "flat", fh: 3.5, seed: 9 });
    const A = (lx, lz) => {
      const [x, z] = p.at(lx, lz);
      return { x, y: p.s.y, z };
    };
    this.m.hq.armory = A(-10.4, 1);
    this.m.hq.evidence = A(-7, -11);
    this.m.hq.board = A(10.4, 0.5);
    this.m.klad.push({ ...A(-6, -3.3), t: 2, n: "Sk\xE5pen", pris: 0, v: 2.6 });
    this.m.heists.push({ id: this.m.heists.length, key: "polis-evidence", shell: p.s.id, k: "evidence", ...A(-7, -12.6), r: 2 });
    this.m.cells = [A(8, -6.8), A(8, -12.2)];
    for (const [lx, lz] of [[-3, 11.5], [3, 11.5], [-7, 9.5], [7, 9.5]]) this.m.spawns.police.push({ ...A(lx, lz), yaw: p.yaw + Math.PI });
    this.sign(-87.55, 4.5, 100, HP2, 8.6, 1.35, "POLIS", "box", 3107839, 16777215);
    this.sign(-87.4, 13.2, 100, HP2, 6, 2, "POLIS", "neon", 5213695);
    this.prop("antenna", -108, 100, 0, { y: 14.7 + CURB });
    this.light(-108, 24, 100, 16719904, 1.2, 8, "red");
    for (const z of [92, 97, 103, 108]) this.prop("bollard", -85.6, z);
    this.prop("flagpole", -84.5, 95, 0);
    this.prop("flagpole", -84.5, 105, 0);
    this.m.hq.garage = { x: -77.5, y: CURB, z: 112, yaw: Math.PI };
    this.m.cars.push({ x: -73, z: 92.85, yaw: -HP2, k: "police" }, { x: -73, z: 95.75, yaw: -HP2, k: "police" }, { x: -73, z: 106.45, yaw: -HP2, k: "policevan" });
    this.bld(-110, 120.6, 15.6, 11.4, 1, "modern", { h: 4.4, tint: 6122878, y0: CURB, name: "Polisgarage" });
    this.sign(-102, 3.6, 120.6, HP2, 4.4, 0.9, "GARAGE", "plate", 14674418);
    this.prop("fence", -94, 126.2, 0, { w: 16, h: 2.4 });
    this.prop("barrier", -90, 117, 0.1, { w: 3 });
    this.prop("barrier", -93.6, 117.3, -0.1, { w: 3 });
    this.prop("cone", -88, 114);
    this.prop("cone", -87, 115.4);
    this.prop("dumpster", -99, 124.6, Math.PI);
    this.bld(-111, 84.4, 13.6, 5.6, 1, "modern", { h: 3.6, tint: 8161430, y0: CURB, name: "Arrest-intag" });
    this.light(-80, 6, 90, 14478335, 1.1, 15, "street");
    this.light(-80, 6, 112, 14478335, 1.1, 15, "street");
    this.prop("lamp", -83.5, 86.5, 0);
    this.prop("lamp", -83.5, 115.5, 0);
    for (let i = 0; i < 5; i++) this.prop("bush", -86 + r.range(-0.4, 0.4), 82.6 + i * 1.1, 0, { s: 0.8 });
    this.m.loot.push({ x: -96, y: CURB, z: 124.6, r: 0, k: "tool" });
  }
  harbour() {
    const r = this.rng;
    this.bld(-104.4, 151, 24, 15, 1, "ind", { h: 6, roof: "saw", tint: 8362652, name: "Fiskhall", y0: CURB, shops: [S2("S", 3, 9, "gate", "", 0), S2("S", 13, 20, "gate", "", 0)] });
    this.sign(-104.4, 5, 158.8, 0, 9, 1.4, "FISKHALLEN", "flat", 15398648);
    for (let i = 0; i < 5; i++) this.bld(-113.5 + i * 7.6, 180, 6.4, 8.4, 1, "boat", { y0: CURB, ridge: "z", roof: "gable", gh: 3.2, h: 3.2 });
    this.bld(-76.5, 150, 11, 13, 2, "brick", { shops: [S2("E", 2, 11, "bar", "FISKBAR", 5887743)] });
    this.prop("netrack", -92, 168, 0.1);
    this.prop("netrack", -100, 168.6, -0.1);
    this.prop("netrack", -84, 168.2, 0);
    for (const [x, z] of [[-110, 163], [-108.6, 163.4], [-109.4, 162], [-88, 162.6], [-86.8, 162.8]]) this.prop("fishbox", x, z, r.range(0, 1));
    this.prop("fishbox", -109.3, 162.9, 0.4, { y: CURB + 0.42 });
    this.prop("barrel", -96, 161.6);
    this.prop("barrel", -95.2, 162);
    this.prop("smallcrane", -79, 171, 0);
    this.light(-90, 6, 166, 16758896, 1.1, 15, "street");
    this.prop("lamp", -91.5, 164.4, 0);
    this.light(-108, 6, 172, 16758896, 0.9, 13, "street");
    this.prop("lamp", -109.5, 171, 0);
    this.prop("buoys", -72.6, 164, 0.3);
    this.m.loot.push({ x: -112, y: CURB, z: 165, r: 0.2, k: "crate" }, { x: -73, y: CURB, z: 160, r: HP2, k: "trash" });
    this.m.cars.push({ x: -82, z: 178, yaw: 0, k: "pickup" });
    {
      const k = this.shell("klubb", "klubb", "KLUBB MIDNATT", -19.6, 158, HP2, 16, 20, 5, {
        S: [o(8, 2.2, 0, 2.7, "door")],
        N: [o(13.6, 1.3, 0, 2.3, "door")],
        inner: [w(-8, -5, 8, -5, 5, [o(2.6, 1.4, 0, 2.4, "gap"), o(12.4, 1.3, 0, 2.3, "door")]), w(-1.6, -10, -1.6, -5, 5, [])],
        doors: [[0, 10, 0, 2.2, 2.7, "steel", "none"], [5.6, -10, 0, 1.3, 2.3, "steel", "locked"], [4.4, -5, 0, 1.3, 2.3, "steel", "staff"]],
        style: "brick",
        tint: 5976384,
        inTint: 2826808,
        floor: "concrete",
        lights: [[-3, 4, 16723872, 1.5], [3, 1, 4873471, 1.6], [-4, -1.5, 10108159, 1.4], [6, 6, 16752704, 0.8], [3, -7.4, 16760954, 0.8], [-5, -7.4, 16728160, 0.7]]
      });
      k.P("barcounter", 5.6, 3.4, -HP2, { w: 8 });
      k.P("barshelf", 7.6, 3.4, -HP2, { w: 7 });
      k.P("djbooth", -3, -3.7, 0);
      k.P("dancefloor", -2.6, 1.2, 0, { w: 7, d: 6 });
      for (const z of [-2.6, 0, 2.6, 5.2]) k.P("booth", -7, z, HP2);
      k.P("speaker", -7.2, -4.3, 0.3);
      k.P("speaker", 0.8, -4.3, -0.3);
      k.P("safe", 0, -9.3, 0);
      k.P("desk", 3, -8.4, 0);
      k.P("couch", 6.8, -7.4, -HP2);
      k.P("pool", -5, -7.6, HP2);
      k.P("discoball", -2.6, 1.2, 0, { y: 4 });
      this.npc(k, "bartender", 6.7, 3.4, HP2);
      this.npc(k, "guard", 1.6, 8.4, 0.2);
      this.npc(k, "guard", 3, -6.6, Math.PI);
      this.npc(k, "dancer", -3.6, 1, 0.5);
      this.npc(k, "dancer", -1.4, 2.2, 2);
      this.npc(k, "dancer", -2.4, -0.4, 4);
      this.heist(k, "register", 5.4, 3.4, 1.8);
      this.heist(k, "safe", 0, -8.5, 1.7);
      this.bld(-19.6, 158, 20, 16, 2, "brick", { lift: 5, tint: 5976384, roof: "gable", ridge: "x", roofTint: 3356735 });
      this.sign(-9.2, 4.3, 158, HP2, 7.6, 1.8, "MIDNATT", "mono", 16723880);
      this.sign(-8.6, 8.4, 164.6, 0, 1.5, 4.4, "KLUBB", "blade", 9063423);
      this.prop("ropes", -8.35, 160.1, 0);
      this.prop("ropes", -8.35, 155.9, 0);
    }
    this.bld(-19.6, 145.8, 20, 8, 3, "brick", { shops: [S2("E", 1, 7, "bar", "SNOOKER", 6029199)] });
    this.bld(-22, 176.6, 24.8, 16.6, 3, "plaster", { shops: [S2("S", 2, 12, "bar", "HAMNKROGEN", 16753226), S2("S", 14, 23, "shop", "REDERI", 8374527), S2("E", 2, 14, "bar", "JAZZ", 16765286)] });
    this.bld(-47, 150.6, 14.6, 18, 3, "brick", { roof: "gable" });
    this.bld(-47, 174.4, 14.6, 21.8, 4, "brick", { roof: "gable", shops: [S2("S", 2, 12, "shop", "SEGELMAKARE", 16769696)] });
    for (const [x, z, a] of [[-38.7, 151.6, HP2], [-37.4, 166.6, 0], [-32.8, 156, HP2]]) this.prop("dumpster", x, z, a);
    this.prop("trashbags", -31.6, 158.6);
    this.prop("barrel", -38.5, 158.4);
    this.prop("barrel", -38.7, 159.4);
    this.prop("pallet", -38.4, 162, 0.2);
    this.prop("walllamp", -39.5, 160.5, HP2, { y: 3.6 });
    this.light(-38.2, 3.6, 160.5, 16747082, 1, 10, "street");
    this.prop("graffiti", -39.62, 154, HP2, { y: 1.5, w: 6, h: 2.4 });
    this.prop("graffiti", -29.75, 162.5, -HP2, { y: 1.5, w: 4.4, h: 2 });
    this.prop("ac", -39.5, 178, HP2, { y: 3.4 });
    this.m.loot.push({ x: -38.6, y: CURB, z: 153.7, r: 0, k: "trash" }, { x: -31.4, y: CURB, z: 151, r: -HP2, k: "crate" });
    this.m.cars.push({ x: -34.6, z: 181.6, yaw: 0, k: "van" });
    {
      const l = this.shell("lager", "lager", "HAMNLAGRET", 32, 157, 0, 32, 22, 7, {
        S: [o(5, 5, 0, 4, "garage"), o(14, 1.4, 0, 2.4, "door"), o(20, 5, 0, 4, "garage"), o(27.6, 5, 0, 4, "garage")],
        N: [o(4, 3, 4.4, 5.8, "win"), o(12, 3, 4.4, 5.8, "win"), o(20, 3, 4.4, 5.8, "win"), o(28, 1.4, 0, 2.4, "door")],
        E: [o(6, 3, 4.4, 5.8, "win"), o(16, 3, 4.4, 5.8, "win")],
        W: [o(16, 3, 4.4, 5.8, "win")],
        inner: [w(8, -11, 8, -4.5, 3.2, []), w(8, -4.5, 16, -4.5, 3.2, [o(1.6, 1.3, 0, 2.3, "door")])],
        doors: [[-2, 11, 0, 1.4, 2.4, "steel", "locked"], [12, -11, 0, 1.4, 2.4, "steel", "locked"], [9.6, -4.5, 0, 1.3, 2.3, "steel", "staff"], [-11, 11, 0, 5, 4, "garage", "none"], [4, 11, 0, 5, 4, "garage", "locked"], [11.6, 11, 0, 5, 4, "garage", "locked"]],
        style: "ind",
        tint: 9062968,
        trim: 3093560,
        inTint: 10260352,
        floor: "concrete",
        roofed: true,
        lights: [[-10, 3, 16767400, 1.5], [2, 3, 16767400, 1.5], [11, 3, 16767400, 1.3], [-8, -6, 16767400, 1.2], [12, -7.6, 14676223, 0.8]]
      });
      for (const [x, z, h] of [[-13, -3, 3], [-13, 1.4, 2], [-8, -3, 3], [-8, 1.4, 3], [-3, -3, 2], [-3, 1.4, 3], [2, -3.4, 3]]) l.P("rack", x, z, 0, { w: 3.6, h });
      l.P("mezz", -4, -9, 0, { w: 22, d: 4, h: 3.2 });
      l.P("stairs", 8.4 - 1.6, -5.2, Math.PI, { w: 1.4, d: 4.4, h: 3.2 });
      l.P("desk", 13.4, -9.4, 0);
      l.P("safe", 15, -6, -HP2);
      l.P("forklift", 7, 4, 0.7);
      for (const [x, z, a] of [[14, 0, 0.2], [14.4, 2, 0], [13.6, 1, 0.1], [-14.6, 8, 0.1], [5, -1, 0.3]]) l.P("crate", x, z, a);
      l.P("crate", 14, 1, 0.4, { y: 1 });
      l.P("pallet", 9, 8, 0.1);
      l.P("crate", -10, -9.4, 0.2, { y: 3.2 });
      l.P("techcrate", 13, 5, 0.1);
      l.P("techcrate", 11.4, 5.4, -0.2);
      l.P("techcrate", -12.8, -9.6, 0, { y: 3.2 });
      this.npc(l, "guard", 0, 6, Math.PI);
      this.npc(l, "guard", 10.5, 1.5, 0.5);
      this.npc(l, "guard", -10, -8.8, 0);
      this.heist(l, "crates", 12.4, 4.6, 2.2);
      this.heist(l, "crates", -11.5, -9.2, 2);
      this.heist(l, "safe", 14.2, -6.4);
      this.sign(32, 5.75, 168.25, 0, 11, 1.3, "HAMNLAGRET 3", "flat", 15984328);
      this.sign(48.3, 5, 157, HP2, 6, 1.2, "NORRFRAKT", "flat", 14084342);
      for (const x of [21, 36, 43.6]) this.light(x, 5.2, 169.6, 16763018, 1, 11, "street");
      this.prop("truck", 21, 176, Math.PI, { c: 3112912 });
      this.prop("pallet", 29, 172, 0.2);
      this.prop("pallet", 29.2, 172.1, 0.5, { y: CURB + 0.16 });
      this.prop("barrier", 41, 179, 0, { w: 3 });
      this.prop("barrier", 45, 179.2, 0.1, { w: 3 });
      this.prop("container", 13.2, 158, HP2, { c: 13127727 });
      this.prop("container", 13.2, 164.6, HP2, { c: 3963480 });
      this.prop("dumpster", 51.6, 150, -HP2);
      this.m.loot.push({ x: 51.6, y: CURB, z: 160, r: -HP2, k: "crate" }, { x: 13, y: CURB, z: 151.6, r: 0, k: "tool" });
      this.m.cars.push({ x: 35.6, z: 176.5, yaw: 0, k: "van" });
    }
    {
      const cols = [13127727, 3108784, 3963480, 14197050, 9059142, 5595242, 14869210, 5935022];
      const put = (x, z, yaw, n3) => {
        for (let i = 0; i < n3; i++) this.prop("container", x + (i ? r.range(-0.12, 0.12) : 0), z, yaw + (i ? r.range(-0.03, 0.03) : 0), { y: CURB + i * 2.6, c: r.pick(cols) });
      };
      for (const [x, z, n3] of [[74, 146, 3], [74, 149, 2], [80.6, 146, 2], [74, 158, 1], [80.6, 158, 3], [80.6, 161, 2], [74, 170, 2], [74, 173, 3], [82, 172, 1], [90.6, 146, 3], [97.2, 146, 2], [97.2, 149, 1], [92, 158, 2], [98.6, 158, 3], [98.6, 161, 1], [92, 171, 3], [92, 174, 2], [107, 146, 2], [113.6, 146, 3], [113.6, 158, 2], [107, 170, 3], [113.6, 173, 2]]) put(x, z, 0, n3);
      put(105.6, 160, HP2, 2);
      put(86.4, 166, HP2, 1);
      put(108, 153, HP2, 1);
      put(103, 179.6, 0.15, 1);
      this.prop("gantrycrane", 75.5, 194, 0);
      this.light(75.5, 13, 194, 16769712, 1.8, 24, "street");
      this.light(75.5, 13.6, 202, 16769712, 1.3, 17, "street");
      this.m.loot.push({ x: 84.1, y: 7.4, z: 190.2, r: -HP2, k: "tech" });
      this.light(85, 9, 153, 16758896, 1.3, 18, "street");
      this.light(103, 9, 166, 16758896, 1.3, 18, "street");
      this.prop("mast", 86.4, 153.4, 0);
      this.prop("mast", 103, 166.6, 0);
      this.bld(114, 182, 6.4, 5, 2, "ind", { gh: 3.3, fh: 2.8, tint: 14210248, roof: "flat", y0: CURB, name: "Hamnkontor" });
      this.sign(114, 3.02, 184.64, 0, 4.4, 0.72, "HAMNKONTOR", "plate", 2239024, 15328470);
      for (const [x, z] of [[84, 153], [100, 154], [110, 164], [88, 178]]) this.prop("barrel", x, z);
      this.m.loot.push({ x: 89.4, y: CURB, z: 150.6, r: 0, k: "crate" }, { x: 78, y: CURB, z: 164.6, r: 0.4, k: "weapon" }, { x: 111, y: CURB, z: 177, r: 0, k: "tech" }, { x: 104, y: CURB, z: 174.6, r: 1, k: "crate" });
    }
    for (let x = -126; x <= 126; x += 9) if (Math.abs(x - 93.7) > 4 && Math.abs(x + 93.7) > 4) this.prop("bitt", x, 201.2);
    for (let x = -117; x <= 120; x += 26) {
      this.prop("lamp", x, 199.8, Math.PI);
      this.light(x, 5.4, 198.2, 16757865, 1.15, 13);
    }
    this.prop("pier", -93.7, 222, 0, { w: 5, d: 40, y: 0 });
    this.prop("pier", 93.7, 226, 0, { w: 6, d: 48, y: 0 });
    this.prop("pier", -100, 238, HP2, { w: 4, d: 14, y: 0 });
    for (const z of [212, 230]) {
      this.prop("lamp_park", -91.6, z, 0, { y: 0.1 });
      this.light(-91.6, 3.2, z, 16761466, 0.8, 9);
    }
    for (const z of [214, 236]) {
      this.prop("lamp_park", 96.3, z, 0, { y: 0.1 });
      this.light(96.3, 3.2, z, 16761466, 0.8, 9);
    }
    this.prop("fishboat", -99.5, 215, 0, { y: WATER_Y, c: 3829660 });
    this.prop("fishboat", -88.5, 226, Math.PI, { y: WATER_Y, c: 12075823 });
    this.prop("rowboat", -88.3, 209, 0.1, { y: WATER_Y });
    this.prop("ferry", 20, 205.9, HP2, { y: WATER_Y });
    this.prop("freighter", 62, 207.3, HP2, { y: WATER_Y });
    this.m.loot.push({ x: 72.5, y: WATER_Y + 2.15, z: 209.8, r: 0, k: "weapon" });
    this.light(11, 2.4, 205.9, 16768168, 0.62, 9, "street");
    this.light(24, 2.4, 202.8, 16768168, 0.55, 9, "street");
    this.light(31, 5.6, 205.9, 16770748, 0.6, 12, "street");
    this.light(13, 5, 205.9, 16768168, 0.45, 9, "street");
    this.m.loot.push({ x: 13, y: WATER_Y + 1.62, z: 208, r: -HP2, k: "crate" }, { x: 18.5, y: WATER_Y + 4.25, z: 205.9, r: 0, k: "tool" });
    this.m.cars.push({ x: 50, z: 190.6, yaw: HP2, k: "sedan" }, { x: -52, z: 190.6, yaw: HP2, k: "wagon" });
  }
  /** Lyktstolpar, bänkar, papperskorgar, parkerade bilar längs trottoarerna. */
  streetFurniture() {
    const r = this.rng;
    const lampAt = (x, z, yaw) => {
      this.prop("lamp", x, z, yaw, { y: CURB });
      this.light(x + Math.sin(yaw) * 1.5, 5.5, z + Math.cos(yaw) * 1.5, 16757865, 1.25, 14);
    };
    const kinds = ["trashcan", "hydrant", "bench", "newsbox", "bikerack", "planter", "cabinet", "trashcan", "planter", "parkmeter"];
    for (const b of this.blocks) {
      const sides = [
        // x0,z0,x1,z1, yaw ut mot gatan
        [b.x0 + 0.55, b.z0 + 6, b.x0 + 0.55, b.z1 - 6, -HP2],
        [b.x1 - 0.55, b.z0 + 6, b.x1 - 0.55, b.z1 - 6, HP2],
        [b.x0 + 6, b.z0 + 0.55, b.x1 - 6, b.z0 + 0.55, Math.PI],
        [b.x0 + 6, b.z1 - 0.55, b.x1 - 6, b.z1 - 0.55, 0]
      ];
      sides.forEach(([x0, z0, x1, z1, yaw], si) => {
        const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
        const nLamp = 3;
        for (let i = 0; i < nLamp; i++) {
          const t = (i + (si % 2 ? 0.5 : 0.05)) / nLamp * L;
          if (t < L) lampAt(x0 + ux * t, z0 + uz * t, yaw);
        }
        for (let t = 2.6; t < L; t += r.range(3.4, 7)) {
          const li = (t / L * nLamp - (si % 2 ? 0.5 : 0.05)) % 1;
          if (Math.abs(li) < 0.08 || Math.abs(li) > 0.92) continue;
          if (r.chance(0.38)) continue;
          const k = r.pick(kinds);
          if (this.m.doors.some((d) => Math.hypot(d.x - x0 - ux * t, d.z - z0 - uz * t) < 2.9 + d.w * 0.3)) continue;
          this.prop(k, x0 + ux * t, z0 + uz * t, yaw + (k === "bench" ? Math.PI : 0), { y: CURB });
        }
      });
    }
    for (const v of STREETS_V.slice(1, 4)) for (const h of STREETS_H.slice(0, 3)) {
      this.prop("traffic", v.x + v.w / 2 + 0.7, h.z + h.w / 2 + 0.7, Math.PI, { y: CURB });
      this.prop("traffic", v.x - v.w / 2 - 0.7, h.z - h.w / 2 - 0.7, 0, { y: CURB });
    }
    this.prop("busstop", 9.1, 118, HP2, { y: CURB });
    this.prop("busstop", -9.1, 45, -HP2, { y: CURB });
    this.prop("busstop", -66, 122, HP2, { y: CURB });
    this.light(9.4, 2.4, 118, 15135999, 0.8, 6, "always");
    this.light(-9.4, 2.4, 45, 15135999, 0.8, 6, "always");
    const spots = [
      { x: -55.6, z: 40, yaw: 0, k: "sedan" },
      { x: -55.6, z: 118, yaw: 0, k: "hatch" },
      { x: 55.6, z: 58, yaw: Math.PI, k: "wagon" },
      { x: 68.4, z: 60, yaw: 0, k: "sedan" },
      { x: 5.9, z: 104, yaw: 0, k: "taxi" },
      { x: -5.9, z: 118, yaw: Math.PI, k: "sport", lock: true },
      { x: 5.9, z: 156, yaw: 0, k: "sedan" },
      { x: -30, z: 80.2, yaw: HP2, k: "hatch" },
      { x: 55.6, z: 152, yaw: 0, k: "moped" },
      { x: -8.2, z: 153, yaw: 1.35, k: "moped" },
      { x: 40, z: 128, yaw: HP2, k: "wagon" }
    ];
    this.m.cars.push(...spots);
    for (const [x, z] of [[58, 160], [58.4, 163], [60, 165], [58.2, 157]]) this.prop("cone", x, z, 0, { y: 0 });
    this.prop("barrier", 60, 155, 0, { w: 2.4, y: 0 });
    this.prop("roadwork", 60, 160.5, 0, { y: 0 });
    this.light(60, 1.2, 155, 16751134, 0.8, 6, "always");
    this.billboard(-128.6, 30, -HP2, "V\xC4LKOMMEN TILL NORRHAMN", 5227519);
    this.billboard(128.8, 100, HP2, "LAG & ORDNING?", 16734810);
    for (const b of this.blocks) {
      const k = 1.5;
      this.m.peds.push({ pts: [{ x: b.x0 + k, z: b.z0 + k }, { x: b.x1 - k, z: b.z0 + k }, { x: b.x1 - k, z: b.z1 - k }, { x: b.x0 + k, z: b.z1 - k }] });
    }
  }
  // ------------------------------------------------------------------ byar
  /** Knuffar undan ett hus (halva måtten hw×hd) tills det står fritt från vägar och andra hus. */
  clear(x, z, hw, hd, yaw, pad = 1.7, air = 0.95) {
    const c = Math.cos(yaw), s = Math.sin(yaw), R3 = Math.hypot(hw, hd);
    for (let it = 0; it < 80; it++) {
      let worst = 0.02, dx = 0, dz = 0;
      for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, -0.5, 0, 0.5, 1]) {
        const X = x + u * hw * c + v * hd * s, Z = z - u * hw * s + v * hd * c;
        for (const r of this.m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
          const p = r.pts[i], q = r.pts[i + 1];
          if (Math.abs(p.x - X) > 24 || Math.abs(p.z - Z) > 24) continue;
          const g = segDist(X, Z, p.x, p.z, q.x, q.z), def = r.w / 2 + pad - g.d;
          if (def > worst) {
            const rx = p.x + (q.x - p.x) * g.t, rz = p.z + (q.z - p.z) * g.t, l = Math.hypot(x - rx, z - rz) || 1;
            worst = def;
            dx = (x - rx) / l;
            dz = (z - rz) / l;
          }
        }
      }
      for (const b of this.m.buildings) {
        const d = dist2(x, z, b.x, b.z), m = (R3 + Math.hypot(b.w, b.d) / 2) * air;
        if (d < m && m - d > worst) {
          worst = m - d;
          dx = (x - b.x) / (d || 1);
          dz = (z - b.z) / (d || 1);
        }
      }
      if (worst <= 0.02) break;
      const k = Math.min(0.5, worst + 0.05);
      x += dx * k;
      z += dz * k;
    }
    return [x, z];
  }
  villages() {
    const r = this.rng;
    const first = this.m.props.length;
    const house = (x, z, yaw, style, w0 = 9, d0 = 6.6, floors = 1, o0 = {}) => {
      const [X, Z] = this.clear(x, z, w0 / 2 + 0.4, d0 / 2 + 0.4, yaw, 1.7, style === "boat" ? 0.7 : 0.95);
      return this.bld(X, Z, w0, d0, floors, style, { yaw, y0: this.H(X, Z), ...o0 });
    };
    const store2 = (v, x, z, yaw, style, tint, name, c, board) => {
      [x, z] = this.clear(x, z, 5, 4.6, yaw, 2.4);
      const sh = this.shell("handel", "handel-" + v.key, name, x, z, yaw, 9, 7, 3.1, {
        S: [o(2.1, 2.4, 0.8, 2.2, "win"), o(5, 1.5, 0, 2.25, "door"), o(7.6, 1.6, 0.8, 2.2, "win")],
        N: [o(7.6, 1.2, 0, 2.2, "door")],
        doors: [[0.5, 3.5, 0, 1.5, 2.25, "wood", "none"], [3.1, -3.5, 0, 1.2, 2.2, "wood", "none"]],
        style,
        tint,
        trim: 16052454,
        inTint: 13215864,
        floor: "wood",
        roofed: true,
        lights: [[0, 0.4, 16769212, 0.86]]
      });
      sh.P("counter", -1.2, -1, 0, { w: 4.6 });
      sh.P("shelf", -1.4, -3.1, 0, { w: 4.4, txt: "tr\xE4" });
      sh.P("barrel", 3.8, 2.6);
      sh.P("crate", 3.7, 1.4, 0.2);
      sh.P("box", -4, 2.6, 0.2);
      sh.P("scale", -2.4, -1, 0, { y: 1.02 });
      v.shell = sh.s.id;
      const [bx, bz] = sh.at(-1.2, 0.3);
      v.buyer = { x: bx, z: bz, yaw: yaw + Math.PI };
      this.npc(sh, "buyer", -1.2, -2, 0);
      const f = sh.at(0.5, 4);
      this.sign(f[0], sh.s.y + 3.38, f[1], yaw, 5.4, 0.74, name, "plate", c, board);
      this.m.signs[this.m.signs.length - 1].leg = 0.3;
      const q = sh.at(0.5, 5);
      this.light(q[0], sh.s.y + 2.4, q[1], 16761466, 1.1, 9);
      return sh;
    };
    const lamp = (x, z, yaw = 0) => {
      [x, z] = this.clear(x, z, 0.2, 0.2, 0, 0.9);
      const y = this.H(x, z);
      this.prop("lamp_village", x, z, yaw);
      this.light(x, y + 3.9, z, 16760440, 1.05, 12);
    };
    const [bj, ta2, os, st] = this.m.villages;
    {
      const { x, z } = bj;
      store2(bj, x - 2, z - 15, 0, "falu", 9318180, "BJ\xD6RKBY LANTHANDEL", 16049856, 3104058);
      house(x - 20, z - 12, 0.5, "falu");
      house(x + 15, z - 17, -0.3, "falu", 8, 6.4);
      house(x + 25, z + 13, -1.2, "falu", 9, 6.6);
      house(x - 24, z + 14, 1.1, "villa", 9.6, 7, 2);
      house(x + 2, z + 22, Math.PI, "falu", 10, 7);
      house(x - 10, z + 24.5, 2.9, "barn", 13, 9, 1, { gh: 4.4, h: 4.4 });
      this.prop("maypole", x + 7, z + 11.5);
      this.prop("well", x - 8, z + 10);
      this.prop("flagpole", x + 14, z - 7, 0);
      this.prop("bench", x + 3, z + 13.5, 0.4);
      this.prop("tractor", x - 17, z + 18, 0.6);
      this.prop("hay", x - 21, z + 23, 0.2);
      this.prop("hay", x - 19, z + 24.6, 1.1);
      this.prop("mailboxes", x + 11, z - 4.6, 0);
      for (let i = 0; i < 4; i++) this.prop("woodpile", x + r.range(-26, 26), z + r.pick([-24, 27]) + r.range(-1, 1), r.range(0, 3));
      lamp(x + 8, z - 5.4);
      lamp(x - 12, z + 5.8);
      this.m.cars.push({ x: x + 8, z: z - 12, yaw: 0.3, k: "epa" }, { x: x - 14, z: z - 7, yaw: 1.4 - Math.PI, k: "pickup" });
      this.m.loot.push({ x: x - 20.4, y: bj.y, z: z + 25.5, r: -HP2, k: "tool" }, { x: x + 19, y: bj.y, z: z - 12, r: 1, k: "crate" });
    }
    {
      const { x, z } = ta2;
      store2(ta2, x - 14, z + 2, HP2, "falu", 8014378, "TALLMO JAKT & FISKE", 16769696, 3812384);
      const [kx, kz] = this.clear(x + 21, z - 0.8, 4.9, 11.6, 0);
      this.bld(kx, kz + 2.8, 9, 17, 1, "church", { y0: this.H(kx, kz + 2.8), gh: 6, h: 6, ridge: "z", roof: "gable", roofTint: 3356735 });
      this.prop("steeple", kx, kz - 8.6, 0);
      this.light(kx, this.H(kx, kz - 8.6) + 2.6, kz - 12, 16763018, 0.9, 9);
      this.light(kx, this.H(kx, kz - 8.6) + 17.6, kz - 8.6, 16763018, 0.7, 7);
      house(x - 13, z - 15, 1.2, "falu", 9, 6.6);
      house(x + 14, z + 21, Math.PI - 0.2, "falu", 9, 6.6);
      house(x - 14, z + 20, 1.9, "falu", 8, 6.4);
      house(x + 14, z - 22, -0.4, "villa", 9, 7, 2);
      house(x - 26, z + 9, HP2, "barn", 12, 8, 1, { gh: 4, h: 4 });
      for (const [dx, dz, a] of [[-24, -4, 0.1], [-25, -9, 0.15], [25, 20, 1.4]]) this.prop("logs", x + dx, z + dz, a);
      this.prop("graves", x + 27, z + 5, 0);
      this.prop("bench", x + 13, z + 3, -HP2);
      this.prop("well", x + 11, z + 12);
      lamp(x - 6.4, z - 8);
      lamp(x + 10, z + 7);
      this.m.cars.push({ x: x - 9, z: z + 13.5, yaw: 0.3 + Math.PI, k: "pickup" });
      this.m.loot.push({ x: x - 23, y: ta2.y, z: z + 17, r: 0, k: "tool" }, { x: x + 18, y: ta2.y, z: z - 16, r: 1, k: "weapon" });
    }
    {
      const { x, z } = os;
      store2(os, x - 12, z + 13, HP2 + 0.3, "villa", 12043984, "\xD6STERVIK IT & RADIO", 12577023, 2049640);
      house(x + 17, z - 16, -0.5, "villa", 10, 7.4, 2);
      house(x - 17, z - 15, 0.6, "villa", 10, 7.4, 2);
      house(x + 21, z + 13, -1.3, "villa", 10, 7.4, 2);
      house(x - 24, z + 4, 1.5, "villa", 9, 7, 1);
      house(x - 1, z + 24, Math.PI, "villa", 10, 7.4, 2);
      const [dx, dz] = this.clear(x - 2, z - 27, 6.4, 4.2, 0);
      this.bld(dx, dz, 12, 7, 1, "modern", { y0: this.H(dx, dz), h: 3.6, tint: 11844802, roof: "flat", name: "Datahall" });
      this.prop("ac", dx + 4, dz + 3.8, 0, { y: this.H(dx, dz) + 1.2 });
      this.prop("dish", dx - 5, dz, 0.4, { y: this.H(dx, dz) + 3.6 });
      this.prop("trampoline", x + 12, z + 19);
      this.prop("bench", x - 6, z + 6, 1.8);
      this.prop("flagpole", x + 10, z - 10);
      lamp(x - 7, z - 8.6);
      lamp(x + 12, z + 4);
      this.m.cars.push({ x: x + 13, z: z - 9.6, yaw: Math.PI - 0.6, k: "wagon" }, { x: x - 13.5, z: z + 21, yaw: 0.3 + Math.PI, k: "hatch" });
      this.m.loot.push({ x: x - 4.5, y: os.y, z: z - 20, r: 0, k: "tech" }, { x: x + 26, y: os.y, z: z + 6, r: 1, k: "crate" });
    }
    {
      const { x, z } = st;
      store2(st, x + 3, z - 14, 0, "boat", 10501164, "STRANDN\xC4S B\xC5T & BETE", 16183516, 1795440);
      house(x - 16, z - 11, 0.4, "falu", 8, 6.4);
      house(x + 19, z - 12, -0.5, "villa", 9, 7, 1);
      house(x - 24, z + 4, 1.3, "falu", 8, 6.2);
      house(x + 21, z + 12, -1.9, "falu", 8, 6.4);
      const cz = coast(x) - 3;
      for (let i = 0; i < 4; i++) house(x - 15 + i * 8, Math.min(cz - 7, z + 24), 0, "boat", 6, 7.4, 1, { ridge: "z" });
      this.prop("pier", x + 13, cz + 14, 0, { w: 3.6, d: 30, y: -0.1 });
      this.prop("fishboat", x + 18.6, cz + 18, 0.05, { y: WATER_Y, c: 3112815 });
      this.prop("rowboat", x + 9.4, cz + 11, 0.2, { y: WATER_Y });
      this.prop("netrack", x - 8, z + 7, 0.3);
      this.prop("fishbox", x - 3, z + 11, 0.2);
      this.prop("fishbox", x - 2, z + 11.6, 0.8);
      this.prop("buoys", x + 11, z + 10, 0);
      lamp(x - 4, z - 6);
      lamp(x + 10, z + 7);
      this.m.cars.push({ x: x + 11, z: z - 11, yaw: 0.2 + Math.PI, k: "van" }, { x: x - 10, z: z + 11, yaw: 2, k: "epa" });
      this.m.loot.push({ x: x + 14, y: st.y, z: z + 14, r: 0, k: "crate" }, { x: x - 20, y: st.y, z: z + 10, r: 1, k: "tool" });
    }
    const big = { trampoline: 2.2, tractor: 2, hay: 1.2, woodpile: 1.4, logs: 2.6, well: 1.2, mailboxes: 0.8, flagpole: 0.3, bench: 0.9, netrack: 1.6, fishbox: 0.6, buoys: 0.8, maypole: 1, graves: 3 };
    for (const p of this.m.props.slice(first)) {
      const R3 = big[p.t];
      if (!R3) continue;
      const [x, z] = this.clear(p.x, p.z, R3, R3, 0, 0.7);
      if (x !== p.x || z !== p.z) {
        p.x = x;
        p.z = z;
        p.y = this.H(x, z);
      }
    }
  }
  // ------------------------------------------------------------------ landsbygd
  countryside() {
    const r = this.rng;
    {
      const gx = 150, gz = 52;
      const g = this.shell("gomstalle", "gomstalle", "Gamla verkstan", gx, gz, 0, 13, 10, 4, {
        S: [o(4, 4.2, 0, 3.2, "garage"), o(9.6, 1.3, 0, 2.3, "door")],
        E: [o(5, 2, 1.1, 2.3, "win")],
        N: [o(3, 2.2, 1.4, 2.5, "win"), o(10.4, 1.2, 0, 2.3, "door")],
        doors: [[-2.5, 5, 0, 4.2, 3.2, "garage", "none"], [3.1, 5, 0, 1.3, 2.3, "steel", "none"], [3.9, -5, 0, 1.2, 2.3, "steel", "none"]],
        style: "brick",
        tint: 8014396,
        trim: 3817285,
        inTint: 9208436,
        floor: "concrete",
        roofed: true,
        lights: [[-2, 0.5, 16768178, 1], [4, -2, 16766630, 0.66]]
      });
      g.P("bed", 5.4, -3.6, HP2);
      g.P("carlift", -3, 0.5, 0);
      g.P("toolrack", -6.2, -1, HP2);
      g.P("tires", -5.6, -4.2, 0);
      g.P("couch", 5.1, 1.5, 0);
      g.P("tv", 5.1, 4.55, Math.PI);
      g.P("barrel", -5.9, 3.7);
      g.P("barrel", -5.2, 4.2);
      const A = (lx, lz) => {
        const [x, z] = g.at(lx, lz);
        return { x, y: g.s.y, z };
      };
      this.m.hideout = { x: gx, y: g.s.y, z: gz, bed: A(4.2, -3), stash: A(1.4, -3.9), bench: A(-1.5, -3.9) };
      this.m.klad.push({ ...A(2.68, -4.4), t: 1, n: "Garderoben", pris: 0, v: 0.5 });
      for (const [lx, lz] of [[2, 0], [0.6, 2], [3.4, 2.6], [1, -2]]) this.m.spawns.crime.push({ ...A(lx, lz), yaw: Math.PI });
      this.m.cars.push({ x: gx - 9.5, z: gz + 4, yaw: 0.1, k: "van" }, { x: gx + 9.4, z: gz + 6, yaw: -0.5, k: "moped" });
      this.sign(gx - 2.5, g.s.y + 3.44, gz + 5.2, 0, 4, 0.44, "BILVERKSTAD", "flat", 14996140);
      this.prop("wrecks", gx + 11, gz - 5, 0.4, { h: 1 });
      this.prop("tires", gx + 8.4, gz + 1.6);
      this.prop("lamp_village", gx - 7.6, gz + 8);
      this.light(gx - 7.6, g.s.y + 3.9, gz + 8, 16756832, 0.9, 11);
      this.m.scraps.push({ id: this.id++, x: gx + 12, y: this.H(gx + 12, gz), z: gz, r: 0 });
    }
    {
      const y = this.H(206, -182);
      this.prop("runway", 206, -182, -0.4 - HP2, { w: 10, d: 62, y: y + 0.02 });
      this.bld(186, -166, 13, 10, 1, "ind", { y0: this.H(186, -166), h: 5, roof: "gable", tint: 9280152, yaw: 0.6, name: "Hangar" });
      this.prop("windsock", 196, -170);
      this.prop("barrel", 194, -164);
      this.prop("barrel", 194.8, -164.6);
      this.m.loot.push({ x: 192, y: this.H(192, -162), z: -162, r: 0.6, k: "weapon" }, { x: 180, y: this.H(180, -174), z: -174, r: 2, k: "tool" });
      for (let i = -2; i <= 2; i++) {
        const a = -0.4 - HP2;
        for (const sd of [-1, 1]) {
          const lx = sd * 5.6, lz = i * 13;
          const px = 206 + lx * Math.cos(a) + lz * Math.sin(a), pz = -182 - lx * Math.sin(a) + lz * Math.cos(a);
          this.prop("rwlight", px, pz);
          if (i % 2 === 0) this.light(px, this.H(px, pz) + 0.5, pz, 5884159, 0.35, 5, "always");
        }
      }
    }
    this.prop("rails", 0, -268, HP2, { d: 580, y: 3.4 });
    this.prop("tunnel", -284, -268, HP2, { y: 3.4 });
    this.prop("tunnel", 284, -268, -HP2, { y: 3.4 });
    this.prop("lamp_village", -60, -257);
    this.light(-60, this.H(-60, -257) + 3.9, -257, 16760440, 1, 12);
    this.m.loot.push({ x: -52, y: 3.4, z: -262, r: 0.3, k: "tech" }, { x: -84, y: 3.4, z: -260.5, r: 0.1, k: "crate" });
    const line = (pts) => {
      let prev = null;
      for (const [x, z] of pts) {
        const y = this.H(x, z);
        const p = { x, y, z };
        this.m.poles.push(p);
        this.prop("pole", x, z, 0, { y });
        if (prev) for (const o0 of [-0.7, 0.7]) this.m.wires.push({ ax: prev.x + o0, ay: prev.y + 8.1, az: prev.z, bx: x + o0, by: y + 8.1, bz: z });
        prev = p;
      }
    };
    line([[80, 20.4], [68, -8], [58, -34], [44, -58], [34, -76], [38, -108], [56, -138], [74, -166], [84, -188]]);
    line([[44, -58], [84, -76], [126, -80], [166, -72], [188, -42], [204, -34]]);
    line([[34, -76], [-22, -86], [-62, -106], [-104, -118], [-142, -132]]);
    line([[-104, -118], [-126, -80], [-158, -46], [-198, -24], [-222, 12], [-214, 52]]);
    line([[188, -42], [206, 4], [192, 38], [166, 46]]);
    for (let i = 0; i < 16; i++) {
      const road = r.pick(this.m.roads), p = r.pick(road.pts), a = r.range(0, TAU), x = p.x + Math.cos(a) * (road.w / 2 + 4.5), z = p.z + Math.sin(a) * (road.w / 2 + 4.5);
      if (z < 4 && this.roadDist(x, z) > 3.4 && !this.nearVillage(x, z, 0)) this.m.scraps.push({ id: this.id++, x, y: this.H(x, z), z, r: r.range(0, 6) });
    }
    for (const [x, z] of [[-214, -146], [-130, -140], [-222, -40], [176, -96]]) for (let i = 0; i < 4; i++) {
      const px = x + r.range(-13, 13), pz = z + r.range(-9, 9);
      if (this.roadDist(px, pz) > 4) this.prop("hay", px, pz, r.range(0, 3));
    }
    this.prop("radiotower", -34, -132, 0);
    this.light(-34, this.H(-34, -132) + 30, -132, 16719904, 1.4, 10, "red");
    this.prop("lighthouse", 176, 236, 0, { y: WATER_Y + 0.6 });
    this.light(176, 17.4, 236, 16773312, 1.6, 18, "always");
    this.light(169.7, 2.6, 239.6, 16763018, 0.8, 8);
    this.light(171.8, 1.4, 230.6, 16763018, 0.5, 7);
    this.m.loot.push({ x: 170.2, y: WATER_Y + 1.62, z: 233.6, r: 0.4, k: "weapon", nb: true });
    for (const [x, z, s] of [[176, 238, 1.6], [168, 244, 1], [-150, 236, 1.4], [-160, 244, 0.9], [240, 210, 2], [-246, 214, 2]]) this.prop("skerry", x, z, r.range(0, 6), { s, y: WATER_Y - 0.4 });
  }
  roadDist(x, z) {
    let d = 1e9;
    for (const r of this.m.roads) for (let i = 0; i < r.pts.length - 1; i += 1) {
      const a = r.pts[i], b = r.pts[i + 1];
      if (Math.abs(a.x - x) > 40 || Math.abs(a.z - z) > 40) continue;
      const s = segDist(x, z, a.x, a.z, b.x, b.z).d - r.w / 2;
      if (s < d) d = s;
    }
    return d;
  }
  nearVillage(x, z, pad) {
    return this.m.villages.some((v) => dist2(x, z, v.x, v.z) < v.r + pad);
  }
  // ------------------------------------------------------------------ natur
  nature() {
    const r = new Rng(this.seed + 99);
    const m = this.m;
    const free = (x, z, pad) => {
      if (x > CITY.x0 - 6 && x < CITY.x1 + 6 && z > CITY.z0 - 6) return false;
      if (z > coast(x) - 9) return false;
      if (Math.abs(z + 268) < 7) return false;
      if (this.roadDist(x, z) < 2.6 + pad) return false;
      for (const c of m.clearings) if (dist2(x, z, c.x, c.z) < c.r - 1 + pad) return false;
      if (dist2(x, z, 206, -182) < 34 || dist2(x, z, 186, -166) < 14 || dist2(x, z, 150, 52) < 17) return false;
      for (const p of m.poles) if (dist2(x, z, p.x, p.z) < 2.6) return false;
      for (const b of m.buildings) if (b.z < 6 || Math.abs(b.x) > 132) {
        if (dist2(x, z, b.x, b.z) < Math.hypot(b.w, b.d) / 2 + 1.6 + pad) return false;
      }
      for (const s of m.shells) if (dist2(x, z, s.x, s.z) < Math.hypot(s.w, s.d) / 2 + 1.5 + pad) return false;
      if (dist2(x, z, -34, -132) < 6) return false;
      return true;
    };
    const S0 = 5.4;
    for (let gz = -294; gz < 250; gz += S0) for (let gx = -294; gx < 294; gx += S0) {
      const x = gx + r.range(-2.3, 2.3), z = gz + r.range(-2.3, 2.3);
      const inV = this.nearVillage(x, z, 4);
      const dens = fbm2(x * 0.012, z * 0.012, 3, 41) * 0.75 + 0.36 + smooth(220, 270, Math.max(Math.abs(x), -z)) * 0.5;
      const roll = r.next();
      if (roll > (inV ? 0.1 : dens)) continue;
      if (!free(x, z, inV ? 1.5 : 0.8)) continue;
      const y = this.H(x, z);
      if (y < -0.2) continue;
      const birch = noise2(x * 0.018, z * 0.018, 77) > 0.22;
      const k = inV ? r.chance(0.6) ? 2 : 1 : birch ? r.chance(0.72) ? 2 : 0 : r.chance(0.6) ? 0 : 1;
      m.trees.push({ id: this.id++, x, y: y - 0.12, z, s: r.range(0.78, 1.32), k, r: r.range(0, TAU) });
    }
    let tries = 0;
    while (m.rocks.length < 84 && tries++ < 4e3) {
      const x = r.range(-270, 270), z = r.range(-255, 120);
      if (!free(x, z, 1.5) || this.nearVillage(x, z, 2) || m.rocks.some((q) => dist2(q.x, q.z, x, z) < 13)) continue;
      m.rocks.push({ id: this.id++, x, y: this.H(x, z), z, s: r.range(0.85, 1.35), k: m.rocks.length % 3 === 0 ? "metal" : "stone", r: r.range(0, TAU) });
    }
    m.trees = m.trees.filter((t) => !m.rocks.some((q) => dist2(q.x, q.z, t.x, t.z) < 2.2));
    for (let i = 0; i < 260; i++) {
      const x = r.range(-280, 280), z = r.range(-256, 150);
      if (free(x, z, 1)) this.prop(r.chance(0.55) ? "bush" : "boulder", x, z, r.range(0, 6), { s: r.range(0.6, 1.5) });
    }
    this.wild(free);
  }
  /** Klippor i branterna, vindfällen och stubbar. Egen slump och egna id, så att allt annat på kartan ligger stilla. */
  wild(free) {
    const m = this.m, r = new Rng(this.seed + 4242), H4 = (x, z) => this.H(x, z), S3 = 2;
    let id = 97e4;
    const put = (t, x, z, yaw, o2) => {
      m.props.push({ id: id++, t, x, y: H4(x, z), z, r: yaw, s: 1, v: r.next(), ...o2 });
    };
    const luta = (x, z) => {
      const a = (H4(x + S3, z) - H4(x - S3, z)) / (2 * S3), b = (H4(x, z + S3) - H4(x, z - S3)) / (2 * S3);
      return [a, b, Math.sqrt(a * a + b * b)];
    };
    const K = [], nara2 = (x, z, R3) => K.some((q) => dist2(q[0], q[1], x, z) < R3 * q[2]);
    for (let gz = -292; gz < 200; gz += 5) for (let gx = -292; gx < 294; gx += 5) {
      const x = gx + r.range(-2, 2), z = gz + r.range(-2, 2), k = r.next(), [a, b, l] = luta(x, z), s = r.range(0.72, 1.3) * (l > 1.7 ? 1.25 : 1);
      if (l < 0.92 || l > 6 || k > 0.75 || H4(x, z) < 0.6 || !free(x, z, 3 * s) || nara2(x, z, 6.2)) continue;
      put("klippa", x, z, Math.atan2(-a, -b) + r.range(-0.22, 0.22), { s, h: clamp((Math.atan(l) - 0.88) * 0.8, -0.12, 0.42) });
      K.push([x, z, s]);
    }
    let ras = 0;
    for (let i = 0; i < 9e3 && ras < 90; i++) {
      const x = r.range(-288, 288), z = r.range(-280, 170), [a, b, l] = luta(x, z), s = r.range(0.32, 0.95);
      if (l > 0.75 || l < 0.04 || H4(x, z) < 0.5) continue;
      const u = Math.max(...[3.5, 6, 9].map((q) => luta(x + a / l * q, z + b / l * q)[2]));
      if (u < 0.9 || !free(x, z, 1.5) || this.nearVillage(x, z, 2) || nara2(x, z, 3.4) || m.trees.some((t) => dist2(t.x, t.z, x, z) < 1.7) || m.rocks.some((q) => dist2(q.x, q.z, x, z) < 3.2)) continue;
      put("boulder", x, z, 0, { s });
      ras++;
    }
    m.trees = m.trees.filter((t) => {
      if (nara2(t.x, t.z, 2.4)) return false;
      const l = luta(t.x, t.z)[2];
      if (l > 1.55) return false;
      t.y -= Math.max(0, l - 0.2) * 0.36 * t.s;
      return true;
    });
    const T2 = /* @__PURE__ */ new Map(), key = (x, z) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
    for (const q of [...m.trees, ...m.rocks, ...m.props.filter((p) => p.t === "boulder" || p.t === "bush" || p.t === "hay")]) {
      const k = key(q.x, q.z);
      (T2.get(k) ?? T2.set(k, []).get(k)).push(q);
    }
    const tomt = (x, z, R3) => {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of T2.get(key(x + i * 8, z + j * 8)) ?? []) if (dist2(q.x, q.z, x, z) < R3) return false;
      return true;
    };
    const F = [];
    let n3 = 0;
    for (let i = 0; i < 6e3 && n3 < 46; i++) {
      const x = r.range(-275, 275), z = r.range(-250, 150), L = r.range(3.6, 6.2), stubbe = n3 % 3 === 2, [a, b, l] = luta(x, z);
      if (fbm2(x * 0.012, z * 0.012, 3, 41) < 0.05 || l > 0.32 || H4(x, z) < 0.6 || !free(x, z, 3) || this.nearVillage(x, z, 4) || nara2(x, z, 6) || F.some((q) => dist2(q[0], q[1], x, z) < 26)) continue;
      const yaw = l > 0.06 ? Math.atan2(b, -a) : r.range(0, TAU), sx = Math.sin(yaw), sz = Math.cos(yaw);
      let ok = true;
      for (let q = -1; q <= 1; q += 0.5) if (!tomt(x + sx * q * L * 0.5, z + sz * q * L * 0.5, 1.5)) ok = false;
      if (!ok) continue;
      if (stubbe) put("stubbe", x, z, yaw, { s: r.range(0.85, 1.2) });
      else put("stock", x, z, yaw, { w: L, y: (H4(x - sx * L * 0.4, z - sz * L * 0.4) + H4(x + sx * L * 0.4, z + sz * L * 0.4)) / 2 });
      F.push([x, z]);
      n3++;
    }
  }
  /** Marktyp per kvadratmeter – styr textur, fotsteg och var man får bygga. */
  groundTypes() {
    const m = this.m, half2 = m.half, n3 = half2 * 2;
    m.gn = n3;
    m.ground = new Uint8Array(n3 * n3);
    const G2 = (k) => GROUNDS.indexOf(k);
    const g = m.ground;
    for (let j = 0; j < n3; j++) for (let i = 0; i < n3; i++) {
      const x = i - half2 + 0.5, z = j - half2 + 0.5;
      const y = this.H(x, z);
      let k = G2("grass");
      const f = fbm2(x * 0.012, z * 0.012, 3, 41);
      if (f > 0.04) k = G2("forest");
      const slope = Math.abs(this.H(x + 1.5, z) - this.H(x - 1.5, z)) + Math.abs(this.H(x, z + 1.5) - this.H(x, z - 1.5));
      if (slope > 2.6) k = G2("rock");
      if (y < 0.35 && coast(x) - z < 20 + noise2(x * 0.09, z * 0.09, 17) * 5) k = G2("sand");
      else {
        const u = Math.max(CITY.x0 - x, CITY.z0 - z, x - CITY.x1);
        if (u > 0 && u < 1.1 + noise2(x * 0.31, z * 0.31, 19) * 0.7) k = G2("gravel");
      }
      if (Math.abs(z + 268) < 5) k = G2("gravel");
      g[j * n3 + i] = k;
    }
    const disc = (cx, cz, r, k, noise = 0) => {
      for (let z = Math.floor(cz - r - 3); z <= cz + r + 3; z++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
        if (x < -half2 || z < -half2 || x >= half2 || z >= half2) continue;
        if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) < r + noise * noise2(x * 0.22, z * 0.22, 3)) g[(z + half2) * n3 + x + half2] = G2(k);
      }
    };
    for (const [x, z] of [[-214, -146], [-130, -140], [-222, -40], [176, -96]]) for (let dz = -13; dz <= 13; dz++) for (let dx = -18; dx <= 18; dx++) {
      const i = (z + dz + half2) * n3 + x + dx + half2;
      if (g[i] === G2("grass") || g[i] === G2("forest")) g[i] = G2("field");
    }
    for (const v of m.villages) disc(v.x, v.z, 10, "gravel", 4);
    for (const c of m.clearings) disc(c.x, c.z, c.r - 1, "grass", 2);
    disc(150, 52, 13, "gravel", 3);
    disc(186, -166, 10, "gravel", 3);
    for (const r of m.roads) for (const p of r.pts) disc(p.x, p.z, r.w / 2 + (r.kind === "dirt" ? 0.9 : 1.7), r.kind === "dirt" ? "dirt" : "gravel", 0.8);
    for (const r of m.roads) if (r.kind === "asphalt") for (const p of r.pts) disc(p.x, p.z, r.w / 2 + 0.8, "asphalt");
    for (let z = CITY.z0; z < QUAY_Z; z++) for (let x = CITY.x0; x < CITY.x1; x++) {
      let k = "asphalt";
      for (let b = 0; b < 12; b++) {
        const q = this.blocks[b];
        if (x + 0.5 > q.x0 && x + 0.5 < q.x1 && z + 0.5 > q.z0 && z + 0.5 < q.z1) {
          const inner = x + 0.5 > q.x0 + SIDEWALK && x + 0.5 < q.x1 - SIDEWALK && z + 0.5 > q.z0 + SIDEWALK && z + 0.5 < q.z1 - SIDEWALK;
          k = !inner ? "walk" : b === 2 ? "grass" : b === 6 ? "cobble" : b === 1 ? "grass" : "concrete";
        }
      }
      g[(z + half2) * n3 + x + half2] = G2(k);
    }
  }
  /** Vägnät för bottar och kartritning. */
  navGraph() {
    const N2 = this.m.nav;
    const node2 = (x, z) => {
      for (const q of N2) if (dist2(q.x, q.z, x, z) < 2.5) return q.id;
      N2.push({ id: N2.length, x, z, links: [] });
      return N2.length - 1;
    };
    const link2 = (a, b) => {
      if (a !== b && !N2[a].links.includes(b)) {
        N2[a].links.push(b);
        N2[b].links.push(a);
      }
    };
    for (let j = 0; j < STREETS_H.length; j++) for (let i = 0; i < STREETS_V.length; i++) {
      const a = node2(STREETS_V[i].x, STREETS_H[j].z);
      if (i > 0) link2(a, node2(STREETS_V[i - 1].x, STREETS_H[j].z));
      if (j > 0) link2(a, node2(STREETS_V[i].x, STREETS_H[j - 1].z));
    }
    for (const r of this.m.roads) {
      let prev = -1;
      for (let i = 0; i < r.pts.length; i += 4) {
        const p = r.pts[i];
        const a = node2(p.x, p.z);
        if (prev >= 0) link2(prev, a);
        prev = a;
      }
      const e = r.pts[r.pts.length - 1];
      link2(prev, node2(e.x, e.z));
    }
    for (const r of this.m.roads) for (const e of [r.pts[0], r.pts[r.pts.length - 1]]) {
      const a = node2(e.x, e.z);
      let best = -1, bd = 16;
      for (const q of N2) if (q.id !== a && !N2[a].links.includes(q.id)) {
        const d = dist2(q.x, q.z, e.x, e.z);
        if (d < bd) {
          bd = d;
          best = q.id;
        }
      }
      if (best >= 0) link2(a, best);
    }
  }
};
var P0 = () => ({ x: 0, y: 0, z: 0 });
var o = (mid, width, y0, y1, k) => ({ a: mid - width / 2, b: mid + width / 2, y0, y1, k });
var w = (x0, z0, x1, z1, h, op) => ({ x0, z0, x1, z1, h, t: 0.2, op, ext: false });
var S2 = (side, a, b, kind, name, c) => ({ side, a, b, kind, name, c });
function catmull(p, step) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const n3 = Math.max(2, Math.round(dist2(b[0], b[1], c[0], c[1]) / step));
    for (let k = 0; k < n3; k++) {
      const t = k / n3, t2 = t * t, t3 = t2 * t;
      const f = (u) => 0.5 * (2 * b[u] + (-a[u] + c[u]) * t + (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * t2 + (-a[u] + 3 * b[u] - 3 * c[u] + d[u]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
function sampleGrid(h, n3, step, half2, x, z) {
  const fx = clamp((x + half2) / step, 0, n3 - 1.001), fz = clamp((z + half2) / step, 0, n3 - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n3 + i;
  const a = h[k], b = h[k + 1], c = h[k + n3], d = h[k + n3 + 1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
var BL = blockRects();
function groundHeight(m, x, z) {
  if (x > CITY.x0 && x < CITY.x1 && z > CITY.z0) {
    if (z >= QUAY_Z) return -6;
    if (z > 12) for (let i = 0; i < BL.length; i++) {
      const b = BL[i];
      if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return CURB;
    }
    if (z > 9) return 0;
  }
  return sampleGrid(m.heights, m.n, m.step, m.half, x, z);
}
function groundKindAt(m, x, z) {
  const i = Math.floor(x + m.half), j = Math.floor(z + m.half);
  if (i < 0 || j < 0 || i >= m.gn || j >= m.gn) return "rock";
  return GROUNDS[m.ground[j * m.gn + i]];
}
var cached = null;
function getMap() {
  return cached ??= new MapBuilder().build();
}

// src/shared/sim/building.ts
var ROOF_H = 2.1;
var TRI = [-1.5, -APO3, 1.5, -APO3, 0, 1.7320508];
var SQ = [-APO, -APO, APO, -APO, APO, APO, -APO, APO];
var isFloor = (k) => k === "floor" || k === "floortri" || k === "lucka";
var isRoof = (k) => k === "roof" || k === "rooftri";
var isCell = (k) => k === "fsq" || k === "ftri" || isFloor(k);
var isTri = (k) => k === "ftri" || k === "floortri" || k === "rooftri";
var isWall = (k) => k === "wall" || k === "door" || k === "win" || k === "half" || k === "racke" || k === "garage";
var isBar = (k) => isWall(k) && k !== "half" && k !== "racke";
var HAL = { z: 0.75, r: 0.55 };
var STEGE_Z = 1.24;
var RACKE_H = 1.02;
var LUCKA_NER = 0.08;
function edges(p) {
  const a = isTri(p.k) ? [Math.PI, Math.PI / 3, -Math.PI / 3] : [0, Math.PI / 2, Math.PI, -Math.PI / 2], d = isTri(p.k) ? APO3 : APO;
  return a.map((o2) => {
    const y = p.yaw + o2;
    return { x: p.x + Math.sin(y) * d, z: p.z + Math.cos(y) * d, y: p.y, yaw: y };
  });
}
var near = (a, b, e = 0.2) => Math.abs(a.x - b.x) < e && Math.abs(a.z - b.z) < e && Math.abs(a.y - b.y) < e;
var ut = (p, lx, lz) => {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
};
var horn = (k, p, e) => {
  const q = isTri(k) ? TRI : SQ, f = 1 - e / (isTri(k) ? APO3 : APO), o2 = [];
  for (let i = 0; i < q.length; i += 2) o2.push(...ut(p, q[i] * f, q[i + 1] * f));
  return o2;
};
var over = (a, p, q) => {
  if (Math.abs(p.y - q.y) > 0.5 || Math.abs(p.x - q.x) > 3.3 || Math.abs(p.z - q.z) > 3.3) return false;
  const A = horn(a, p, 0.15), B2 = horn(q.k, q, 0.15);
  return !separated(A, B2) && !separated(B2, A);
};
var cellSpot = (e, tri, out, y) => {
  const n3 = out ? e.yaw : e.yaw + Math.PI, d = tri ? APO3 : APO;
  return { x: e.x + Math.sin(n3) * d, z: e.z + Math.cos(n3) * d, y, yaw: n3, ok: true };
};
function pieceShapes(p) {
  const mt = GRADES[p.g].mat, o2 = [], c = Math.cos(p.yaw), s = Math.sin(p.yaw), H4 = WALL_T / 2, own3 = p.id;
  const loc = (lx, y0, y1, hx, hz = H4, lz = 0, f = F_SOLID) => o2.push(boxShape(p.x + lx * c + lz * s, p.z - lx * s + lz * c, p.y + y0, p.y + y1, hx, hz, p.yaw, f, mt, own3));
  switch (p.k) {
    case "fsq":
      loc(0, -2.6, 0, APO, APO);
      break;
    case "floor":
      loc(0, -FLOOR_T, 0, APO, APO);
      break;
    case "ftri":
      o2.push(triShape(p.x, p.z, p.y - 2.6, p.y, TRI, p.yaw, F_SOLID, mt, own3));
      break;
    case "floortri":
      o2.push(triShape(p.x, p.z, p.y - FLOOR_T, p.y, TRI, p.yaw, F_SOLID, mt, own3));
      break;
    case "lucka": {
      const a = HAL.z - HAL.r, b = HAL.z + HAL.r, w2 = (APO - HAL.r) / 2;
      loc(0, -FLOOR_T, 0, APO, (a + APO) / 2, (a - APO) / 2);
      loc(0, -FLOOR_T, 0, APO, (APO - b) / 2, (APO + b) / 2);
      for (const q of [-1, 1]) loc(q * (HAL.r + w2), -FLOOR_T, 0, w2, HAL.r, HAL.z);
      loc(0, -WALL_H, 0, 0.26, 0.05, STEGE_Z, F_LADDER);
      break;
    }
    case "wall":
      loc(0, 0, WALL_H, APO);
      break;
    case "half":
      loc(0, 0, 1.1, APO);
      break;
    case "racke":
      loc(0, 0, RACKE_H, APO, 0.04, 0, F_MOVE);
      loc(0, RACKE_H - 0.08, RACKE_H, APO, 0.04, 0, F_MOVE | F_SHOT);
      for (const q of [-1.44, 0, 1.44]) loc(q, 0, RACKE_H, 0.05, 0.05, 0, F_MOVE | F_SHOT);
      break;
    /* man ser och skjuter mellan spjälorna */
    case "door":
      loc(-1.025, 0, WALL_H, 0.475);
      loc(1.025, 0, WALL_H, 0.475);
      loc(0, 2.2, WALL_H, 0.55);
      break;
    case "garage":
      loc(-1.375, 0, WALL_H, 0.125);
      loc(1.375, 0, WALL_H, 0.125);
      loc(0, 2.5, WALL_H, 1.25);
      break;
    case "win":
      loc(0, 0, 0.9, APO);
      loc(0, 2, WALL_H, APO);
      loc(-1.075, 0.9, 2, 0.425);
      loc(1.075, 0.9, 2, 0.425);
      break;
    case "stairs":
      o2.push(rampShape(p.x - 0.8 * c, p.z + 0.8 * s, p.y, p.y + WALL_H, 0.68, APO, p.yaw, 0.35, F_SOLID, mt, own3));
      break;
    case "roof": {
      const m = p.h ?? 0;
      o2.push(rampShape(p.x, p.z, p.y, p.y + ROOF_H, APO, APO, p.yaw, FLOOR_T, F_SOLID, mt, own3));
      for (const q of [-1, 1]) if (m & (q < 0 ? 1 : 2)) o2.push(rampShape(p.x + q * APO * c, p.z - q * APO * s, p.y, p.y + ROOF_H, H4, APO, p.yaw, 0, F_SOLID, mt, own3));
      if (m & 4) loc(0, 0, ROOF_H, APO, H4, APO);
      break;
    }
    case "rooftri": {
      const m = p.h ?? 0, t = triShape(p.x, p.z, p.y - FLOOR_T, p.y + ROOF_H / 3, TRI, p.yaw, F_SOLID, mt, own3);
      t.slope = ROOF_H * 2 / 3;
      t.th = FLOOR_T;
      o2.push(t);
      for (const q of [-1, 1]) if (m & (q < 0 ? 1 : 2)) {
        const [x, z] = ut(p, q * 0.75, 0.4330127);
        o2.push(rampShape(x, z, p.y, p.y + ROOF_H, H4, APO, p.yaw - q * Math.PI / 6, 0, F_SOLID, mt, own3));
      }
      break;
    }
    case "ramp":
      o2.push(rampShape(p.x, p.z, p.y - (p.h ?? 1), p.y, APO, APO, p.yaw, 0, F_SOLID, mt, own3));
      break;
  }
  return o2;
}
var TAK = { roof: { L: [-APO, -APO, -APO, APO], R: [APO, -APO, APO, APO], fot: -APO, topp: APO }, rooftri: { L: [-APO, -APO3, 0, 1.7320508], R: [APO, -APO3, 0, 1.7320508], fot: -APO3, topp: 0 } };
function roofMask(p, all) {
  const T2 = TAK[p.k], sq = p.k === "roof";
  let m = sq ? 15 : 11;
  const same2 = (a, b, e = 0.35) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e;
  const side = (q, l) => [ut(q, l[0], l[1]), ut(q, l[2], l[3])], mid = (a) => [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
  const L = side(p, T2.L), R3 = side(p, T2.R), lm = mid(L), rm = mid(R3), fot = ut(p, 0, T2.fot), topp2 = ut(p, 0, T2.topp);
  for (const q of all) {
    if (q.id === p.id || Math.abs(q.y - p.y) > 0.3 || Math.abs(q.x - p.x) > 3.6 || Math.abs(q.z - p.z) > 3.6) continue;
    if (isRoof(q.k)) {
      const U5 = TAK[q.k];
      for (const l of [U5.L, U5.R]) {
        const o2 = side(q, l);
        if (same2(o2[0], L[0]) && same2(o2[1], L[1])) m &= ~1;
        if (same2(o2[0], R3[0]) && same2(o2[1], R3[1])) m &= ~2;
        if (same2(mid(o2), fot)) m &= ~8;
      }
      if (sq && q.k === "roof" && same2(ut(q, 0, APO), topp2)) m &= ~4;
      if (same2(ut(q, 0, U5.fot), fot) || q.k === "roof" && same2(ut(q, 0, APO), fot)) m &= ~8;
    } else if (isBar(q.k)) {
      const c = [q.x, q.z];
      if (same2(c, lm)) m &= ~1;
      else if (same2(c, rm)) m &= ~2;
      else if (sq && same2(c, topp2)) m &= ~4;
      else if (same2(c, fot)) m &= ~8;
    } else if (isCell(q.k) && edges(q).some((e) => same2([e.x, e.z], fot))) m &= ~8;
  }
  return m;
}
var DISK = { z: 0.26, hw: 0.66, hd: 0.17, y: 0.03 };
function utsida(c, p) {
  const tak = (s) => c.col.ceiling(p.x + Math.sin(p.yaw) * s, p.z + Math.cos(p.yaw) * s, 0.1, p.y + 1) < p.y + 9;
  return tak(1.1) && !tak(-1.1) ? p.yaw + Math.PI : p.yaw;
}
var LUCKA_MAX = 1.6;
function depShapes(d, def = DEPLOY[d.k]) {
  if (d.k === "tunnel") return [boxShape(d.x, d.z, d.y + 0.02, d.y + 1.9, 0.5, 0.5, d.yaw, F_NOBUILD, "wood", d.id)];
  if (!def.solid && def.at !== "door") return [];
  if (def.link) return linkShapes(d, def);
  if (def.use === "door" && d.on) return [];
  if (d.k === "saljlucka") {
    const [x, z] = ut(d, 0, DISK.z);
    return [boxShape(d.x, d.z, d.y, d.y + def.h, def.w / 2, def.dp / 2, d.yaw, d.on ? F_MOVE : F_SOLID, "metal", d.id), boxShape(x, z, d.y - 0.06, d.y + DISK.y, DISK.hw, DISK.hd, d.yaw, F_MOVE, "metal", d.id)];
  }
  const f = def.mat === "glass" ? F_MOVE | F_SHOT | F_GLASS : def.at === "win" ? F_MOVE | (d.k === "shut" ? F_SHOT | 4 : 0) : F_SOLID;
  const y0 = def.at === "ceil" ? d.y - def.h : def.at === "wall" ? d.y - def.h / 2 : d.y;
  return [boxShape(d.x, d.z, y0, y0 + def.h, def.w / 2, def.dp / 2, d.yaw, f, (def.mat === "glass" ? "glass" : def.mat) ?? "wood", d.id)];
}
var DIG = 2.2;
var POST = 0.24;
function linkShapes(d, def) {
  const c = Math.cos(d.yaw), n3 = Math.sin(d.yaw), box = (lx, hw, y0) => boxShape(d.x + lx * c, d.z - lx * n3, d.y + y0, d.y + def.h, hw, def.dp / 2, d.yaw, F_SOLID, def.mat ?? "wood", d.id);
  if (!def.use) return [box(0, def.w / 2, -DIG)];
  const o2 = [box(-(def.w - POST) / 2, POST / 2, -DIG), box((def.w - POST) / 2, POST / 2, -DIG)];
  if (!d.on) o2.push(box(0, def.w / 2 - POST, -0.4));
  return o2;
}
var linkEnds = (d) => {
  const w2 = DEPLOY[d.k].w / 2, c = Math.cos(d.yaw) * w2, n3 = Math.sin(d.yaw) * w2;
  return [[d.x + c, d.z - n3], [d.x - c, d.z + n3]];
};
function zoneOk(m, x, z) {
  if (x > CITY.x0 - 10 && x < CITY.x1 + 10 && z > CITY.z0 - 8) return "Inte inne i stan";
  if (Math.abs(x) > 280 || z < -250 || z > 195) return "F\xF6r n\xE4ra kartans kant";
  for (const v of m.villages) if (Math.hypot(x - v.x, z - v.z) < v.r + 8) return `F\xF6r n\xE4ra ${v.name}`;
  for (const e of m.extracts) if (Math.hypot(x - e.x, z - e.z) < 34) return "F\xF6r n\xE4ra en extraktionsplats";
  const h = m.hideout;
  if (Math.hypot(x - h.x, z - h.z) < 18) return "F\xF6r n\xE4ra g\xF6mst\xE4llet";
  for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
    const a = r.pts[i], b = r.pts[i + 1];
    if (Math.abs(a.x - x) > 14 && Math.abs(b.x - x) > 14) continue;
    if (segDist(x, z, a.x, a.z, b.x, b.z).d < r.w / 2 + 2.4) return "F\xF6r n\xE4ra v\xE4gen";
  }
  return null;
}
var NEAR = 13;
var HP3 = Math.PI / 2;
var kvart = (face, yaw, rot) => Math.round((face - yaw) / HP3) * HP3 + yaw + Math.round(rot / HP3) * HP3;
function nearPieces(c, x, y, z) {
  const o2 = [];
  for (const p of c.pieces) if (Math.abs(p.x - x) < NEAR && Math.abs(p.z - z) < NEAR && Math.abs(p.y - y) < NEAR) o2.push(p);
  return o2;
}
function sockets(k, c, near22, face, rot) {
  const P2 = PIECES[k], out = [];
  const found = (q) => q.k === "fsq" || q.k === "ftri";
  if (P2.sock === "found") {
    const tri = k === "ftri";
    for (const p of near22) if (found(p)) for (const e of edges(p)) {
      if (near22.some((q) => q !== p && found(q) && edges(q).some((f) => near(e, f)))) continue;
      out.push(cellSpot(e, tri, true, p.y));
    }
  } else if (P2.sock === "edge") {
    for (const p of near22) if (isCell(p.k)) for (const e of edges(p)) {
      const s = { x: e.x, y: e.y, z: e.z, yaw: e.yaw, ok: true };
      if (near22.some((q) => isWall(q.k) && near(q, s)) || out.some((q) => near(q, s))) continue;
      out.push(s);
    }
  } else if (P2.sock === "cell") {
    const tri = isTri(k), taken4 = (s) => near22.some((q) => (isFloor(q.k) || isRoof(q.k)) && over(k, s, q)) || out.some((q) => near(q, s, 0.3) && Math.abs(Math.sin((q.yaw - s.yaw) / 2)) < 0.05);
    const push = (s) => {
      if (k === "lucka") s.yaw = kvart(face, s.yaw, rot);
      if (!taken4(s)) out.push(s);
    };
    for (const p of near22) {
      if (isBar(p.k)) for (const o2 of [true, false]) push(cellSpot({ x: p.x, z: p.z, y: 0, yaw: p.yaw }, tri, o2, p.y + WALL_H));
      if (isFloor(p.k) && !isRoof(k)) for (const e of edges(p)) push(cellSpot(e, tri, true, p.y));
    }
  } else if (P2.sock === "inner") {
    for (const p of near22) if (p.k === "fsq" || p.k === "floor") {
      if (near22.some((q) => q.k === "stairs" && near(q, p, 0.3))) continue;
      out.push({ x: p.x, y: p.y, z: p.z, yaw: kvart(face, p.yaw, rot), ok: true });
    }
  } else for (const p of near22) if (found(p)) for (const e of edges(p)) {
    if (near22.some((q) => found(q) && q !== p && edges(q).some((f) => near(e, f)))) continue;
    const s = cellSpot(e, false, true, p.y);
    s.yaw = e.yaw + Math.PI;
    const g = c.col.height(e.x + Math.sin(e.yaw) * 3, e.z + Math.cos(e.yaw) * 3);
    s.h = Math.max(0.25, p.y - g + 0.1);
    if (s.h > 2.6) {
      s.ok = false;
      s.why = "F\xF6r brant";
    }
    if (near22.some((q) => q.k === "ramp" && near(q, s, 0.5))) continue;
    out.push(s);
  }
  return out;
}
var checkSpot = (s, k, c, near22) => {
  if (PIECES[k].sock === "found") checkFound(s, k, c, near22);
  else blocked(s, k, c);
  return s;
};
function freeSpot(k, c, x, z, yaw) {
  let mx = -1e9;
  for (const [a, b] of corners(k === "ftri")) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    mx = Math.max(mx, c.col.height(x + a * cs + b * sn, z - a * sn + b * cs));
  }
  return { x, z, y: mx + 0.22, yaw, ok: true };
}
function verifySpot(k, c, w2) {
  const near22 = nearPieces(c, w2.x, w2.y, w2.z);
  let best = null, bd = 0.3;
  for (const s of sockets(k, c, near22, w2.yaw, 0)) {
    const d = Math.hypot(s.x - w2.x, s.y - w2.y, s.z - w2.z) + Math.abs(Math.sin((s.yaw - w2.yaw) / 2)) * (k === "stairs" || k === "lucka" || isRoof(k) ? 2 : 0);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  if (best) return checkSpot(best, k, c, near22);
  if (PIECES[k].sock !== "found") return { ...w2, ok: false, why: "M\xE5ste sitta ihop med n\xE5got" };
  return checkSpot(freeSpot(k, c, w2.x, w2.z, w2.yaw), k, c, near22);
}
var corners = (tri) => tri ? [[-1.5, -APO3], [1.5, -APO3], [0, 1.732], [0, 0]] : [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5], [0, 0]];
function checkFound(s, k, c, nearby) {
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  let lo = 1e9, hi = -1e9;
  for (const [a, b] of corners(k === "ftri")) {
    const h = c.col.height(s.x + a * cs + b * sn, s.z - a * sn + b * cs);
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  if (lo < 0.05) {
    s.ok = false;
    s.why = "F\xF6r n\xE4ra vattnet";
    return;
  }
  if (hi > s.y - 0.02) {
    s.ok = false;
    s.why = "Marken sticker upp";
    return;
  }
  if (s.y - lo > 2.3) {
    s.ok = false;
    s.why = "F\xF6r brant mark";
    return;
  }
  const z = zoneOk(c.m, s.x, s.z);
  if (z) {
    s.ok = false;
    s.why = z;
    return;
  }
  const own3 = new Set(nearby.map((p) => p.id));
  const r = k === "ftri" ? 0.95 : 1.42;
  const o2 = c.col.overlapBox(s.x, s.z, s.y - 0.4, s.y + 0.6, r, r, s.yaw, F_MOVE | F_NOBUILD, (q) => !own3.has(q.own));
  if (o2) {
    s.ok = false;
    s.why = "N\xE5got \xE4r i v\xE4gen";
    return;
  }
  if (nearby.some((q) => (q.k === "fsq" || q.k === "ftri") && Math.hypot(q.x - s.x, q.z - s.z) < (k === "ftri" && q.k === "ftri" ? 1.6 : k === "ftri" || q.k === "ftri" ? 2.2 : 2.9))) {
    s.ok = false;
    s.why = "Krockar med en annan grund";
  }
}
function blocked(s, k, c) {
  if (!s.ok) return;
  const pc = /* @__PURE__ */ new Set();
  for (const p of c.pieces) pc.add(p.id);
  const w2 = isWall(k);
  const o2 = w2 ? c.col.overlapBox(s.x, s.z, s.y + 0.15, s.y + (k === "half" || k === "racke" ? 1 : 2.8), 1.35, 0.06, s.yaw, F_MOVE | F_NOBUILD, (q) => !pc.has(q.own)) : k === "stairs" ? c.col.overlapBox(s.x, s.z, s.y + 0.3, s.y + 2.4, 1.2, 1.2, s.yaw, F_MOVE | F_NOBUILD, (q) => !pc.has(q.own)) : k === "ramp" ? c.col.overlapBox(s.x, s.z, s.y - 0.1, s.y + 1.2, 1.3, 1.3, s.yaw, F_MOVE | F_NOBUILD, (q) => !pc.has(q.own)) : c.col.overlapBox(s.x, s.z, s.y - 0.18, s.y + (isRoof(k) ? 1.4 : 0.1), isTri(k) ? 0.8 : 1.3, isTri(k) ? 0.8 : 1.3, s.yaw, F_MOVE, (q) => !pc.has(q.own) && !(q.own >= 1e6));
  if (o2) {
    s.ok = false;
    s.why = "N\xE5got \xE4r i v\xE4gen";
    return;
  }
  if (k === "lucka") {
    const [x, z] = ut(s, 0, 0.95);
    if (c.col.overlapBox(x, z, s.y - 2.6, s.y - 0.4, 0.28, 0.3, s.yaw, F_MOVE)) {
      s.ok = false;
      s.why = "Stegen f\xE5r inte plats under h\xE5let";
    }
  }
}
function stability(ps2) {
  for (const p of ps2) p.st = p.k === "fsq" || p.k === "ftri" ? 1 : 0;
  const cells = ps2.filter((p) => isCell(p.k)), walls = ps2.filter((p) => isBar(p.k));
  const E = new Map(ps2.filter((p) => isCell(p.k) || isRoof(p.k)).map((c) => [c, edges(c)]));
  const sup = /* @__PURE__ */ new Map();
  for (const p of ps2) {
    const a = [];
    if (isWall(p.k)) {
      for (const c of cells) if (Math.abs(c.y - p.y) < 0.2 && E.get(c).some((e) => near(e, p))) a.push({ p: c, f: 0.9 });
    } else if (isFloor(p.k)) {
      for (const e of E.get(p)) {
        for (const w2 of walls) if (near({ x: w2.x, y: w2.y + WALL_H, z: w2.z }, e)) a.push({ p: w2, f: 0.9 });
        for (const c of cells) if (c !== p && Math.abs(c.y - p.y) < 0.2 && E.get(c).some((q) => near(q, e))) a.push({ p: c, f: 0.62 });
      }
    } else if (isRoof(p.k)) {
      for (const e of E.get(p)) for (const w2 of walls) if (near({ x: w2.x, y: w2.y + WALL_H, z: w2.z }, e)) a.push({ p: w2, f: 0.9 });
    } else if (p.k === "stairs") {
      for (const c of cells) if (near(c, p, 0.3)) a.push({ p: c, f: 0.9 });
    } else if (p.k === "ramp") {
      const e = { x: p.x + Math.sin(p.yaw) * APO, y: p.y, z: p.z + Math.cos(p.yaw) * APO };
      for (const c of cells) if (E.get(c).some((q) => near(q, e, 0.3))) a.push({ p: c, f: 0.9 });
    }
    sup.set(p, a);
  }
  for (let it = 0; it < 24; it++) {
    let ch = false;
    for (const p of ps2) {
      if (p.k === "fsq" || p.k === "ftri") continue;
      let b = 0;
      for (const s of sup.get(p)) b = Math.max(b, s.p.st * s.f);
      if (Math.abs(b - p.st) > 1e-3) {
        p.st = b;
        ch = true;
      }
    }
    if (!ch) break;
  }
  return ps2.filter((p) => p.st < 0.12);
}
var YARD = 24;
function checkLink(k, c, x, z, yaw) {
  const def = DEPLOY[k], gate2 = !!def.use, hw = def.w / 2, cs = Math.cos(yaw), sn = Math.sin(yaw), l = [-1, -0.5, 0, 0.5, 1].map((t) => c.col.height(x + cs * hw * t, z - sn * hw * t)), lo = Math.min(...l), y = Math.max(...l) - 0.03, s = { x, y, z, yaw, ok: true };
  const bad = (w2) => {
    s.ok = false;
    s.why ??= w2;
  };
  const ds2 = [...c.deps];
  if (!ds2.some((d) => d.k === "cupboard" && Math.hypot(d.x - x, d.z - z) < YARD)) bad(ds2.some((d) => d.k === "cupboard") ? "F\xF6r l\xE5ngt fr\xE5n byggsk\xE5pet" : "St\xE4ll ut ett byggsk\xE5p f\xF6rst");
  if (lo < 0.05) bad("F\xF6r n\xE4ra vattnet");
  if (y - lo > (gate2 ? 0.5 : 1.9)) bad(gate2 ? "En grind beh\xF6ver plan mark" : "F\xF6r brant mark");
  const zo = zoneOk(c.m, x, z);
  if (zo) bad(zo);
  const walls = /* @__PURE__ */ new Set(), me = linkEnds({ k, x, z, yaw });
  for (const d of ds2) {
    const e = DEPLOY[d.k];
    if (!e?.link) continue;
    walls.add(d.id);
    const r = Math.hypot(d.x - x, d.z - z);
    if (r > (def.w + e.w) / 2 + 0.2) continue;
    if (r < 1.3 && Math.abs(Math.sin(d.yaw - yaw)) < 0.5) bad("D\xE4r st\xE5r redan en mur");
    if ((gate2 || e.use) && crossing(me, linkEnds(d), gate2, !!e.use)) bad("Muren hamnar i grindens \xF6ppning");
  }
  if (c.col.overlapBox(x, z, y + 0.35, y + def.h - 0.3, hw - 0.1, def.dp / 2, yaw, F_MOVE | F_NOBUILD, (q) => !walls.has(q.own))) bad("N\xE5got \xE4r i v\xE4gen");
  return s;
}
function crossing(a, b, ga, gb) {
  const [[ax, az], [bx, bz]] = a, [[cx, cz], [dx, dz]] = b;
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, D7 = rx * sz - rz * sx;
  if (Math.abs(D7) < 1e-3) return false;
  const t = ((cx - ax) * sz - (cz - az) * sx) / D7, u = ((cx - ax) * rz - (cz - az) * rx) / D7;
  const inn = (q, m) => q > m && q < 1 - m;
  return inn(t, ga ? 0.07 : -0.01) && inn(u, gb ? 0.07 : -0.01);
}
var odd = (rot) => Math.round(rot / (Math.PI / 12)) % 2 !== 0;
function linkSpot(k, c, ox, oy, oz, dx, dy, dz, rot, reach) {
  const hit = c.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE);
  if (!hit) return null;
  const hw = DEPLOY[k].w / 2, ds2 = [];
  for (const d of c.deps) if (DEPLOY[d.k]?.link && Math.hypot(d.x - hit.x, d.z - hit.z) < 9) ds2.push(d);
  let bd = 2.7, best = null;
  for (const d of ds2) linkEnds(d).forEach((e, i) => {
    const l = Math.hypot(hit.x - e[0], hit.z - e[1]);
    if (l < bd && !ds2.some((q) => q !== d && linkEnds(q).some((p) => Math.hypot(p[0] - e[0], p[1] - e[1]) < 0.35))) {
      bd = l;
      best = { e, s: i ? -1 : 1, d };
    }
  });
  const B2 = best;
  if (!B2) return hit.shape && hit.shape.own > 0 && ds2.some((d) => d.id === hit.shape.own) ? null : checkLink(
    k,
    c,
    hit.x,
    hit.z,
    /* framsidan utåt, bort från den som bygger */
    snapYaw(Math.atan2(dx, dz) + rot, null)
  );
  const ux = (hit.x - B2.e[0]) * B2.s, uz = (hit.z - B2.e[1]) * B2.s, st = Math.PI / 12;
  let t = Math.round(wrapAngle(Math.atan2(-uz, ux) - B2.d.yaw) / st) * st;
  if (Math.hypot(ux, uz) < 0.25 || Math.abs(t) > 2.2) t = 0;
  const yaw = B2.d.yaw + t;
  return checkLink(k, c, B2.e[0] + Math.cos(yaw) * hw * B2.s, B2.e[1] - Math.sin(yaw) * hw * B2.s, yaw + (odd(rot) ? Math.PI : 0));
}
function gangPar(c, x, z, skip = 0) {
  let b = null, bl = 90;
  for (const d of c.deps) {
    if (d.k !== "tunnel" || d.lk || d.id === skip) continue;
    const l = Math.hypot(d.x - x, d.z - z);
    if (l < bl) {
      bl = l;
      b = d;
    }
  }
  return b && { d: b, l: bl };
}
function gangNej(c, a, b) {
  const l = Math.hypot(a.x - b.x, a.z - b.z);
  if (l < GANG_MIN) return `Minst ${GANG_MIN} meter fr\xE5n den f\xF6rsta luckan`;
  if (l > GANG_MAX) return `${Math.round(l)} meter till den f\xF6rsta luckan. H\xF6gst ${GANG_MAX}.`;
  const g = new Gang(0, [a.x, a.y, a.z], [b.x, b.y, b.z], (x, z) => c.col.height(x, z));
  for (let s = 0; s <= g.L; s += 1.5) if (c.col.height(g.px(s, 0), g.pz(s, 0)) < 0.05) return "Det g\xE5r inte att gr\xE4va under vatten";
  if (Math.max(a.y - g.golv(0), b.y - g.golv(g.L)) > 8.5) return "F\xF6r stor h\xF6jdskillnad";
  const m = /* @__PURE__ */ new Map();
  for (const d of c.deps) if (d.k === "tunnel" && d.lk) m.set(d.id, d);
  for (const d of m.values()) {
    const e = m.get(d.lk);
    if (e && d.id < e.id && strecken(a, b, d, e) < 2.6) return "Krockar med en annan tunnel";
  }
  return null;
}
function strecken(a, b, p, q) {
  const si = (u, v, w2) => Math.sign((v.x - u.x) * (w2.z - u.z) - (v.z - u.z) * (w2.x - u.x));
  if (si(a, b, p) !== si(a, b, q) && si(p, q, a) !== si(p, q, b)) return 0;
  const d = (o2, u, v) => segDist(o2.x, o2.z, u.x, u.z, v.x, v.z).d;
  return Math.min(d(a, p, q), d(b, p, q), d(p, a, b), d(q, a, b));
}
function rakYaw(y, s, tri) {
  const b = s ? Math.atan2(s.s, s.c) : 0, H4 = tri ? Math.PI / 3 : Math.PI / 2;
  return b + Math.round(wrapAngle(y - b) / H4) * H4;
}
function kanter(c, p) {
  const alla = [...c.pieces];
  return edges(p).filter((e) => alla.some((q) => isWall(q.k) && near(q, e, 0.4)) || !alla.some((q) => q !== p && isCell(q.k) && Math.abs(q.y - p.y) < 0.3 && Math.hypot(q.x - p.x, q.z - p.z) < 3.3 && edges(q).some((f) => near(f, e, 0.3))));
}
function innanfor(K, s, p, w2, dp) {
  const D7 = (isTri(p.k) ? APO3 : APO) - WALL_T / 2 - 0.015, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  for (let i = 0; i < 2; i++) for (const e of K) {
    const nx = Math.sin(e.yaw), nz = Math.cos(e.yaw), t = (s.x - p.x) * nx + (s.z - p.z) * nz + (Math.abs(nx * cs - nz * sn) * w2 + Math.abs(nx * sn + nz * cs) * dp) / 2 - D7;
    if (t > 0) {
      s.x -= nx * t;
      s.z -= nz * t;
    }
  }
}
var GLID = [];
for (let u = -15; u <= 15; u++) for (let v = -4; v <= 4; v++) GLID.push([u * 0.06, v * 0.12]);
GLID.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
function findDepSpot(k, c, ox, oy, oz, dx, dy, dz, rot, reach = 5, want) {
  const def = DEPLOY[k];
  if (!def) return null;
  if (def.link) return linkSpot(k, c, ox, oy, oz, dx, dy, dz, rot, reach);
  const face = Math.atan2(-dx, -dz);
  if (def.at === "lucka") {
    let best = null, bs = 1.3;
    for (const p of c.pieces) {
      if (p.k !== "lucka" || Math.hypot(p.x - ox, p.z - oz) > reach + 1) continue;
      const [hx, hz] = ut(p, 0, HAL.z), vx = hx - ox, vy = p.y - oy, vz = hz - oz, t = Math.max(0.3, vx * dx + vy * dy + vz * dz), q = Math.hypot(ox + dx * t - hx, oy + dy * t - p.y, oz + dz * t - hz);
      if (q >= bs) continue;
      let taken4 = false;
      for (const d of c.deps) if (d.pid === p.id) {
        taken4 = true;
        break;
      }
      bs = q;
      best = { x: hx, y: p.y - LUCKA_NER, z: hz, yaw: p.yaw, ok: !taken4, why: taken4 ? "H\xE5let har redan en lucka" : void 0, pid: p.id };
    }
    return best;
  }
  if (def.at === "door" || def.at === "garage" || def.at === "win") {
    const pk = def.at;
    let best = null, bs = 1.6;
    for (const p of c.pieces) {
      if (p.k !== pk || Math.hypot(p.x - ox, p.z - oz) > reach + 1) continue;
      const cy = p.y + (pk === "win" ? 1.45 : 1.1);
      const vx = p.x - ox, vy = cy - oy, vz = p.z - oz, t = Math.max(0.3, vx * dx + vy * dy + vz * dz);
      const q = Math.hypot(ox + dx * t - p.x, oy + dy * t - cy, oz + dz * t - p.z);
      if (q >= bs) continue;
      let taken4 = false;
      for (const d of c.deps) if (d.pid === p.id && DEPLOY[d.k]?.at !== "karm") {
        taken4 = true;
        break;
      }
      const flip = (want !== void 0 ? Math.cos(want - p.yaw) < 0 : Math.sin(p.yaw) * -dx + Math.cos(p.yaw) * -dz < 0 !== odd(rot)) ? Math.PI : 0;
      bs = q;
      best = { x: p.x, y: p.y + (pk === "win" ? 0.9 : 0), z: p.z, yaw: p.yaw + flip, ok: !taken4, why: taken4 ? "\xD6ppningen \xE4r redan fylld" : void 0, pid: p.id };
      if (k === "saljlucka") {
        best.yaw = utsida(c, p);
        const [x, z] = ut(best, 0, 1);
        if (best.ok && best.y - c.col.ground(x, z, 0.2, best.y + 0.3).y > LUCKA_MAX) {
          best.ok = false;
          best.why = "F\xF6r h\xF6gt upp. Kunderna n\xE5r inte luckan";
        }
      }
    }
    return best;
  }
  if (def.at === "karm") {
    let best = null, bs = 1.5;
    for (const p of c.pieces) {
      if (p.k !== "door" && p.k !== "garage" || Math.hypot(p.x - ox, p.z - oz) > reach + 1) continue;
      const cy = p.y + (p.k === "door" ? 2.31 : 2.62), vx = p.x - ox, vy = cy - oy, vz = p.z - oz, t = Math.max(0.3, vx * dx + vy * dy + vz * dz), q = Math.min(
        Math.hypot(ox + dx * t - p.x, oy + dy * t - cy, oz + dz * t - p.z),
        /* det räcker att titta på dörren */
        Math.hypot(ox + dx * t - p.x, (oy + dy * t - p.y - 1.1) * 0.7, oz + dz * t - p.z) + 0.3
      );
      if (q >= bs) continue;
      let taken4 = false;
      for (const d of c.deps) if (d.pid === p.id && d.k === k) {
        taken4 = true;
        break;
      }
      const yaw = p.yaw + ((ox - p.x) * Math.sin(p.yaw) + (oz - p.z) * Math.cos(p.yaw) < 0 ? Math.PI : 0), n3 = WALL_T / 2 + def.dp / 2;
      bs = q;
      best = { x: p.x + Math.sin(yaw) * n3, y: cy, z: p.z + Math.cos(yaw) * n3, yaw, ok: !taken4, why: taken4 ? "H\xE4r sitter redan en d\xF6rr\xF6ppnare" : void 0, pid: p.id };
    }
    return best;
  }
  let hit = c.col.raycast(ox, oy, oz, dx, dy, dz, reach, F_MOVE), mot2 = null;
  if (!hit) return null;
  const eget = (h) => !!h?.shape && h.shape.own > 0 && h.shape.own < 1e6;
  if (def.at === "floor" && Math.abs(hit.ny) < 0.3 && !PAVAGG.has(k) && eget(hit)) {
    const n3 = c.col.raycast(hit.x + hit.nx * 0.12, hit.y, hit.z + hit.nz * 0.12, 0, -1, 0, 3.2, F_MOVE);
    if (n3 && n3.ny > 0.7 && eget(n3)) {
      mot2 = Math.atan2(hit.nx, hit.nz);
      hit = n3;
    }
  }
  const s = { x: hit.x, y: hit.y, z: hit.z, yaw: face + rot, ok: true };
  const bad = (w2) => {
    s.ok = false;
    s.why ??= w2;
  };
  const indoor = eget(hit);
  let cell = null;
  if (indoor) {
    for (const p of c.pieces) if (p.id === hit.shape.own && isCell(p.k)) {
      cell = p;
      break;
    }
  }
  if (indoor) {
    for (const d of c.deps) if (d.id === hit.shape.own && DEPLOY[d.k]?.at === "lucka") {
      bad("Inte p\xE5 en lucka");
      break;
    }
  }
  if (def.at === "wall") {
    if (Math.abs(hit.ny) > 0.3) bad("M\xE5ste sitta p\xE5 en v\xE4gg");
    s.yaw = Math.atan2(hit.nx, hit.nz);
    s.x += hit.nx * (def.dp / 2 + 0.01);
    s.z += hit.nz * (def.dp / 2 + 0.01);
  } else if (def.at === "ceil") {
    if (hit.ny > -0.5) bad("M\xE5ste h\xE4nga i ett tak");
    s.y -= 0.01;
    s.yaw = Math.round((face + rot) / (Math.PI / 4)) * (Math.PI / 4);
  } else {
    if (hit.ny < 0.7) {
      if (PAVAGG.has(k) && hit.ny > -0.3) {
        s.yaw = Math.atan2(hit.nx, hit.nz);
        s.x += hit.nx * (def.dp / 2 + 0.01);
        s.z += hit.nz * (def.dp / 2 + 0.01);
        s.y -= def.h / 2;
      } else bad("M\xE5ste st\xE5 p\xE5 plan yta");
    }
    s.yaw = hit.ny < 0.7 ? s.yaw : cell && def.at === "floor" ? rakYaw(mot2 ?? face, hit.shape, isTri(cell.k)) + rot : snapYaw(face + rot, hit.shape);
    if (def.at === "floor" && !indoor && hit.shape) bad("Bygg en grund f\xF6rst");
    if (def.at === "ground" && hit.shape) bad("M\xE5ste gr\xE4vas ner i mark");
  }
  if (k === "vapen" && s.ok) {
    const c1 = Math.cos(s.yaw), n1 = Math.sin(s.yaw);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = s.x + u * (def.w / 2 - 0.05) * c1 + n1 * 0.1, z = s.z - u * (def.w / 2 - 0.05) * n1 + c1 * 0.1;
      if (!c.col.raycast(x, s.y + v * (def.h / 2 - 0.05), z, -n1, 0, -c1, 0.4, F_MOVE)) {
        bad("F\xE5r inte plats p\xE5 v\xE4ggen");
        break;
      }
    }
  }
  const tun = k === "tunnel";
  if (tun) {
    let g = !hit.shape;
    if (indoor) {
      for (const p of c.pieces) if (p.id === hit.shape.own && (p.k === "fsq" || p.k === "ftri")) g = true;
    }
    if (!g) bad("M\xE5ste ligga p\xE5 marken eller p\xE5 en grund");
    else if (!hit.shape) {
      if (hit.ny < 0.88) bad("F\xF6r brant mark");
      for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) s.y = Math.max(s.y, c.col.height(s.x + u * 0.45, s.z + v * 0.45) - 0.03);
    }
  }
  if (want !== void 0 && (def.at === "ceil" || def.at !== "wall" && hit.ny >= 0.7)) s.yaw = want;
  const pa = cell && def.at === "floor" && hit.ny >= 0.7 && !tun ? cell : null, K = pa && kanter(c, pa);
  if (pa && K) innanfor(K, s, pa, def.w, def.dp);
  if (!indoor) {
    const z = zoneOk(c.m, s.x, s.z);
    if (z && !def.cop) bad(z);
    if (def.at === "floor" && !hit.shape && !["box1", "bedroll", "wb1", "planter", "cupboard", "dryer"].includes(k)) bad("Bygg en grund f\xF6rst");
  }
  const y0 = def.at === "ceil" ? s.y - def.h : def.at === "wall" ? s.y - def.h / 2 : s.y;
  const trangt = (q) => !!c.col.overlapBox(
    q.x,
    q.z,
    y0 + 0.06,
    y0 + (tun ? 1.85 : Math.max(0.12, def.h - 0.05)),
    def.w / 2 - 0.04,
    Math.max(0.02, def.dp / 2 - 0.04),
    q.yaw,
    /* mattan får gömma en lucka */
    k === "rug" ? F_MOVE : F_MOVE | F_NOBUILD
  );
  if (def.at !== "wall" && trangt(s)) {
    let fri = null;
    if (s.ok && pa && K && want === void 0) for (const t of [0, isTri(pa.k) ? Math.PI / 3 : Math.PI / 2]) {
      for (const [u, v] of GLID) {
        const [x, z] = ut({ x: hit.x, z: hit.z, yaw: s.yaw + t }, u, v), q = { ...s, x, z, yaw: s.yaw + t };
        innanfor(K, q, pa, def.w, def.dp);
        if (!trangt(q)) {
          fri = q;
          break;
        }
      }
      if (fri) break;
    }
    if (fri) Object.assign(s, fri);
    else bad("N\xE5got \xE4r i v\xE4gen");
  }
  if (def.solid) for (const d of c.deps) {
    const e = DEPLOY[d.k];
    if (e.solid || Math.abs(d.y - s.y) > 0.3 || e.at !== def.at) continue;
    void e;
  }
  if (k === "tap" && !c.m.poles.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 16)) bad("Ingen elstolpe inom 16 meter");
  if (tun && s.ok) {
    const q = gangPar(c, s.x, s.z), n3 = q && gangNej(c, q.d, s);
    if (n3) bad(n3);
    else s.info = q ? `Kopplas ihop med luckan ${Math.round(q.l)} meter bort` : `F\xF6rsta luckan. S\xE4tt n\xE4sta ${GANG_MIN} till ${GANG_MAX} meter bort.`;
  }
  if (def.dp > 0.5 && def.at === "floor" && k === "cupboard") {
  }
  return s;
}
var krok = (d, i) => {
  const [x, z] = ut(d, i % 2 ? 0.51 : -0.51, 0.06);
  return [x, d.y + 0.4 - (i >> 1) * 0.36, z];
};
function snapYaw(y, s) {
  const b = s ? Math.atan2(s.s, s.c) : 0;
  return b + Math.round((y - b) / (Math.PI / 12)) * (Math.PI / 12);
}

// src/shared/data/losa.ts
var LATT = 0.04;
var LOSA = {
  // Lätt: far iväg och märks knappt
  cone: { m: 4e-3, v: LATT, k: "plast", t: [0.2, 0.2, 0.65] },
  gnome: { m: 4e-3, v: LATT, k: "lera", t: [0.14, 0.14, 0.6] },
  mower: { m: 0.015, v: LATT, k: "burk", t: [0.28, 0.34, 0.4] },
  trashbags: { m: 0.01, v: LATT, k: "mjuk" },
  fishbox: { m: 0.012, v: LATT, k: "plast" },
  pallet: { m: 0.015, v: LATT, k: "tra" },
  buoys: { m: 0.015, v: LATT, k: "plast" },
  nethill: { m: 0.03, v: LATT, k: "mjuk" },
  lounger: { m: 0.012, v: LATT, k: "tra" },
  deckchairs: { m: 0.012, v: LATT, k: "tra" },
  trashcan: { m: 0.02, v: LATT, k: "burk" },
  barrier: { m: 0.02, v: LATT, k: "burk" },
  grill: { m: 0.02, v: LATT, k: "burk" },
  wheelbarrow: { m: 0.02, v: LATT, k: "burk" },
  scarecrow: { m: 0.015, v: LATT, k: "tra" },
  newsbox: { m: 0.03, v: LATT, k: "burk" },
  scooters: { m: 0.03, v: LATT, k: "burk" },
  lobster: { m: 0.03, v: LATT, k: "tra" },
  tires: { m: 0.04, v: LATT, k: "mjuk" },
  barrel: { m: 0.04, v: LATT, k: "burk" },
  crate: { m: 0.04, v: LATT, k: "tra" },
  fishstack: { m: 0.04, v: LATT, k: "plast" },
  kayaks: { m: 0.05, v: 1.5, k: "plast" },
  beehives: { m: 0.05, v: 1.5, k: "tra" },
  // Fast i marken: kräver fart
  parkmeter: { m: 0.035, v: 3, k: "stal" },
  vagvisare: { m: 0.04, v: 3, k: "stal" },
  ortsskylt: { m: 0.05, v: 3, k: "stal" },
  postbox: { m: 0.045, v: 2, k: "burk" },
  mailboxes: { m: 0.05, v: 2.5, k: "tra" },
  milkstand: { m: 0.05, v: 2, k: "tra" },
  picket: { m: 0.05, v: 2, k: "tra" },
  infoboard: { m: 0.06, v: 3, k: "tra" },
  roundpole: { m: 0.07, v: 2, k: "tra" },
  // Tungt: går att köra omkull, men det känns
  bikerack: { m: 0.07, v: 3, k: "stal" },
  bikerow: { m: 0.09, v: 3, k: "stal" },
  hydrant: { m: 0.1, v: 5, k: "stal" },
  planter: { m: 0.1, v: 2.5, k: "tra" },
  hay: { m: 0.12, v: 1.5, k: "mjuk" },
  cabledrum: { m: 0.13, v: 2, k: "tra" }
};
var losBroms = (m, two) => 1 - Math.min(0.6, m * (two ? 6 : 1));

// src/shared/world/solid.ts
var OWN_DOOR = 1e6;
var OWN_PANE = 11e5;
var OWN_TREE = 12e5;
var OWN_ROCK = 13e5;
var OWN_LOS = 14e5;
function buildSolid(m) {
  const col = new CollisionWorld((x, z) => groundHeight(m, x, z));
  const T2 = m.tak;
  col.linor = T2.linor;
  for (const [i, t] of T2.tak.entries()) for (const q of takFormer(t, T2.fritt[i])) col.add(q);
  for (const b of m.buildings) {
    const mat = b.style === "falu" || b.style === "boat" || b.style === "barn" || b.style === "villa" ? "wood" : "stone";
    col.add(boxShape(b.x, b.z, b.lift > 0 ? b.y0 + b.lift : b.y0 - 2, b.y0 + b.h, b.w / 2, b.d / 2, b.yaw, F_SOLID, mat));
  }
  for (const s of m.shells) {
    const c = Math.cos(s.yaw), n3 = Math.sin(s.yaw);
    const mat = s.kind === "handel" || s.kind === "gomstalle" ? "wood" : "stone";
    const add = (lx, lz, y0, y1, hx, hz, yaw, f = F_SOLID, mt = mat) => {
      if (y1 - y0 < 0.02 || hx < 0.01) return;
      col.add(boxShape(s.x + lx * c + lz * n3, s.z - lx * n3 + lz * c, s.y + y0, s.y + y1, hx, hz, s.yaw + yaw, f, mt));
    };
    add(0, 0, -0.6, 0, s.w / 2, s.d / 2, 0, F_SOLID, "stone");
    if (s.roofed) add(0, 0, s.h, s.h + 0.12, s.w / 2 + 0.2, s.d / 2 + 0.2, 0);
    for (const w2 of s.walls) {
      const dx = w2.x1 - w2.x0, dz = w2.z1 - w2.z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(-uz, ux);
      const part = (a, b, y0, y1, f = F_SOLID) => {
        const q = (a + b) / 2;
        add(w2.x0 + ux * q, w2.z0 + uz * q, y0, y1, (b - a) / 2, w2.t / 2, yaw, f);
      };
      const op = [...w2.op].sort((a, b) => a.a - b.a);
      let p = 0;
      for (const o2 of op) {
        if (o2.a > p) part(p, o2.a, 0, w2.h);
        if (o2.y0 > 0.02) part(o2.a, o2.b, 0, o2.y0);
        if (o2.y1 < w2.h - 0.02) part(o2.a, o2.b, o2.y1, w2.h);
        if (o2.k === "bars") part(o2.a, o2.b, o2.y0, o2.y1, F_MOVE);
        p = Math.max(p, o2.b);
      }
      if (p < L - 0.01) part(p, L, 0, w2.h);
    }
  }
  for (const [i, p] of m.props.entries()) {
    const q = PROP_COL[p.t];
    if (!q) continue;
    const list2 = typeof q === "function" ? q(p) : q;
    const c = Math.cos(p.r), n3 = Math.sin(p.r);
    const L = LOSA[p.t];
    if (L) {
      const own3 = OWN_LOS + i, s = [];
      for (const k of list2) {
        const wx = p.x + k[1] * c + k[2] * n3, wz = p.z - k[1] * n3 + k[2] * c;
        if (k[0] === "b") s.push(boxShape(wx, wz, p.y + k[3], p.y + k[4], k[5], k[6], p.r, (k[8] ?? F_SOLID) | F_LOS, k[7], own3));
        else if (k[0] === "c") s.push(cylShape(wx, wz, p.y + k[3], p.y + k[4], k[5], (k[7] ?? F_SOLID) | F_LOS, k[6], own3));
      }
      if (!s.length && L.t) s.push(boxShape(p.x, p.z, p.y, p.y + L.t[2], L.t[0], L.t[1], p.r, F_LOS, "metal", own3));
      for (const f of s) col.add(f);
      if (s.length) col.losa.set(i, { m: L.m, v: L.v, s });
      continue;
    }
    for (const k of list2) {
      const wx = p.x + k[1] * c + k[2] * n3, wz = p.z - k[1] * n3 + k[2] * c;
      if (k[0] === "b") {
        const f = k[8] ?? F_SOLID;
        if (f) col.add(boxShape(wx, wz, p.y + k[3], p.y + k[4], k[5], k[6], p.r, f, k[7]));
      } else if (k[0] === "c") {
        const f = k[7] ?? F_SOLID;
        if (f) col.add(cylShape(wx, wz, p.y + k[3], p.y + k[4], k[5], f, k[6]));
      } else col.add(rampShape(wx, wz, p.y + k[3], p.y + k[4], k[5], k[6], p.r + k[7], k[9] ?? 0, k[10] ?? F_SOLID, k[8]));
    }
  }
  const trees = /* @__PURE__ */ new Map(), rocks = /* @__PURE__ */ new Map();
  for (const t of m.trees) trees.set(t.id, col.add(cylShape(t.x, t.z, t.y - 0.5, t.y + 6 * t.s, (t.k === 2 ? 0.17 : 0.25) * t.s, F_MOVE | F_SHOT, "wood", OWN_TREE + t.id)));
  for (const r of m.rocks) rocks.set(r.id, col.add(cylShape(r.x, r.z, r.y - 0.5, r.y + 1.05 * r.s, 0.95 * r.s, F_SOLID, r.k === "metal" ? "metal" : "stone", OWN_ROCK + r.id)));
  const doors = m.doors.map((d, i) => col.add(boxShape(d.x, d.z, d.y, d.y + d.h, d.w / 2, d.look === "vault" ? 0.17 : 0.05, d.yaw, d.look === "glass" ? F_MOVE | F_SHOT | F_GLASS : d.look === "bars" ? F_MOVE : F_SOLID, d.look === "glass" ? "glass" : d.look === "wood" ? "wood" : "metal", OWN_DOOR + i)));
  const panes = m.panes.map((p, i) => col.add(boxShape(p.x, p.z, p.y0, p.y1, p.hw, 0.03, p.yaw, F_MOVE | F_SHOT | F_GLASS, "glass", OWN_PANE + i)));
  return { col, doors, panes, trees, rocks };
}

// src/shared/sim/nav.ts
function nearestNode(m, x, z) {
  let b = 0, d = 1e9;
  for (const n3 of m.nav) {
    const q = dist2(n3.x, n3.z, x, z);
    if (q < d) {
      d = q;
      b = n3.id;
    }
  }
  return b;
}
function roadEdge(m, x, z) {
  let b = 1e9;
  for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
    const p = r.pts[i], q = r.pts[i + 1], d = segDist(x, z, p.x, p.z, q.x, q.z).d - r.w / 2;
    if (d < b) b = d;
  }
  return b;
}
function roadPath(m, a, b) {
  const N2 = m.nav.length, g = new Float64Array(N2).fill(1e9), from = new Int32Array(N2).fill(-1), done = new Uint8Array(N2);
  g[a] = 0;
  const open = [a];
  const T2 = m.nav[b];
  while (open.length) {
    let k = 0, bf = 1e9;
    for (let i = 0; i < open.length; i++) {
      const n4 = m.nav[open[i]];
      const f = g[n4.id] + dist2(n4.x, n4.z, T2.x, T2.z);
      if (f < bf) {
        bf = f;
        k = i;
      }
    }
    const c2 = open.splice(k, 1)[0];
    if (c2 === b) break;
    if (done[c2]) continue;
    done[c2] = 1;
    const n3 = m.nav[c2];
    for (const l of n3.links) {
      const o2 = m.nav[l];
      const q = g[c2] + dist2(n3.x, n3.z, o2.x, o2.z);
      if (q < g[l]) {
        g[l] = q;
        from[l] = c2;
        open.push(l);
      }
    }
  }
  if (a !== b && from[b] === -1) return [];
  const out = [b];
  let c = b;
  while (c !== a) {
    c = from[c];
    out.push(c);
  }
  return out.reverse();
}
var G = 580;
var O = 290;
var FREE = 1;
var WALL = 2;
var DOOR = 3;
var POL = 4;
var BUILT = 5;
var LAS = 6;
var GOMD = 7;
var hard = (c) => c === WALL || c === BUILT;
var WalkGrid = class {
  constructor(w2) {
    this.w = w2;
  }
  w;
  c = new Uint8Array(G * G);
  ex = new Uint8Array(G * G);
  ez = new Uint8Array(G * G);
  h = new Float32Array(G * G);
  g = new Float32Array(G * G);
  from = new Int32Array(G * G);
  st = new Uint32Array(G * G);
  cl = new Uint32Array(G * G);
  stamp = 0;
  heap = [];
  hf = [];
  idx(x, z) {
    const i = Math.floor(x + O), j = Math.floor(z + O);
    return i < 0 || j < 0 || i >= G || j >= G ? -1 : j * G + i;
  }
  /** Glöm rutor kring en ändring i världen. */
  dirty(x, z, r = 4) {
    r += 1;
    for (let j = Math.floor(z - r + O); j <= z + r + O; j++) for (let i = Math.floor(x - r + O); i <= x + r + O; i++) if (i >= 0 && j >= 0 && i < G && j < G) {
      const k = j * G + i;
      this.c[k] = this.ex[k] = this.ez[k] = 0;
    }
  }
  tmp = [];
  /** Får en kropp med fötterna på höjden y plats i punkten? */
  test(l, x, z, y) {
    const col = this.w.col;
    let door = 0, built = false;
    for (const q of l) {
      const top = col.topAt(q, x, z), bot = q.th > 0 ? top - q.th : q.y0;
      if (top <= y + 0.5 || bot >= y + 1.7 || !col.overlapXZ(q, x, z, 0.3)) continue;
      if (q.own >= OWN_DOOR && q.own < OWN_PANE) {
        const d = this.w.m.doors[q.own - OWN_DOOR];
        if (d.lock === "none" || d.lock === "staff") {
          door ||= DOOR;
          continue;
        }
        if (d.lock === "police") {
          door = POL;
          continue;
        }
      }
      if (q.own > 0 && q.own < 1e6) {
        const d = this.w.deps.get(q.own);
        if (d && DEPLOY[d.k].use === "door" && !(DEPLOY[d.k].link && q.hx < 0.2)) {
          if (d.k === "lonn") door = GOMD;
          else door ||= LAS;
          continue;
        }
        built = true;
        continue;
      }
      return WALL;
    }
    return built ? BUILT : door || FREE;
  }
  near(x, z) {
    const col = this.w.col;
    return col.query(x - 0.5, z - 0.5, x + 0.5, z + 0.5, this.tmp).filter((q) => q.f & F_MOVE && !col.dynamic.includes(q));
  }
  cell(k) {
    const s = this.c[k];
    if (s) return s;
    const x = k % G - O + 0.5, z = Math.floor(k / G) - O + 0.5, col = this.w.col;
    const t = col.height(x, z), sea = t < WATER_Y;
    let y = t;
    const l = this.near(x, z), hi = sea ? WATER_Y + 2.6 : t + 2.4, lo = sea ? WATER_Y + 2.2 : t + 1;
    for (const q of l) {
      const top = col.topAt(q, x, z);
      if (top > y && top < hi && col.overlapXZ(q, x, z, 0.08) && (q.own < 1e6 || q.own >= OWN_LOS)) {
        if (top <= lo || q.own > 0 && q.own < 1e6) y = Math.max(y, top);
      }
    }
    this.h[k] = y;
    return this.c[k] = y < WATER_Y + 0.5 ? WALL : this.test(l, x, z, y);
  }
  /** Kanten mellan rutan och nästa åt +x eller +z. Tunna väggar kan ligga precis mellan två fria rutor. */
  edge(k, dz) {
    const A = dz ? this.ez : this.ex;
    const s = A[k];
    if (s) return s;
    const o2 = k + (dz ? G : 1);
    if (this.cell(k) === WALL || this.cell(o2) === WALL) return A[k] = WALL;
    const x = k % G - O + (dz ? 0.5 : 1), z = Math.floor(k / G) - O + (dz ? 1 : 0.5);
    return A[k] = this.test(this.near(x, z), x, z, Math.max(this.h[k], this.h[o2]));
  }
  /** Går det att ta sig mellan två grannrutor? */
  pass(k, dx, dz) {
    if (!dz) return this.edge(dx > 0 ? k : k - 1, false);
    if (!dx) return this.edge(dz > 0 ? k : k - G, true);
    const kx = k + dx, kz = k + dz * G;
    return this.edge(dx > 0 ? k : k - 1, false) === FREE && this.edge(dz > 0 ? k : k - G, true) === FREE && this.edge(dz > 0 ? kx : kx - G, true) === FREE && this.edge(dx > 0 ? kz : kz - 1, false) === FREE ? FREE : WALL;
  }
  free(x, z) {
    const k = this.idx(x, z);
    return k >= 0 && !hard(this.cell(k));
  }
  /** Närmaste fria ruta. */
  snap(x, z, r = 4) {
    const k = this.idx(x, z);
    if (k >= 0 && !hard(this.cell(k))) return k;
    let b = -1, bd = 1e9;
    const R3 = Math.ceil(r);
    for (let j = -R3; j <= R3; j++) for (let i = -R3; i <= R3; i++) {
      const q = this.idx(x + i, z + j);
      if (q < 0 || i * i + j * j >= bd || hard(this.cell(q))) continue;
      bd = i * i + j * j;
      b = q;
    }
    return b;
  }
  /** Närmaste fria punkt i världen. */
  spot(x, z, r = 4) {
    const k = this.snap(x, z, r);
    return k < 0 ? null : k === this.idx(x, z) ? [x, z] : [k % G - O + 0.5, Math.floor(k / G) - O + 0.5];
  }
  push(k, f) {
    const h = this.heap, v = this.hf;
    let i = h.length;
    h.push(k);
    v.push(f);
    while (i > 0) {
      const p = i - 1 >> 1;
      if (v[p] <= f) break;
      h[i] = h[p];
      v[i] = v[p];
      i = p;
    }
    h[i] = k;
    v[i] = f;
  }
  pop() {
    const h = this.heap, v = this.hf, r = h[0];
    const k = h.pop(), f = v.pop();
    const n3 = h.length;
    if (n3) {
      let i = 0;
      for (; ; ) {
        let c = i * 2 + 1;
        if (c >= n3) break;
        if (c + 1 < n3 && v[c + 1] < v[c]) c++;
        if (v[c] >= f) break;
        h[i] = h[c];
        v[i] = v[c];
        i = c;
      }
      h[i] = k;
      v[i] = f;
    }
    return r;
  }
  /** Sant om senaste vägen nådde ända fram. */
  full = false;
  /** A* med girig heuristik. cop = får gå genom polisens dörrar. breach = räkna med att slå sig igenom spelarbyggen. */
  path(ax, az, bx, bz, max = 16e3, doorCost = 2, cop = false, breach2 = false) {
    const no = (c) => c === WALL || (cop ? !breach2 && c >= BUILT : c === POL || c === BUILT && !breach2), cost = (c) => c < DOOR ? 0 : cop && c === LAS ? 14 : c === BUILT || cop && c === GOMD ? 26 : doorCost;
    this.full = false;
    const a = this.snap(ax, az), b = this.snap(bx, bz);
    if (a < 0 || b < 0) return null;
    if (a === b) {
      this.full = true;
      return [[bx, bz]];
    }
    const st = ++this.stamp;
    this.heap.length = 0;
    this.hf.length = 0;
    const tx = b % G, tz = Math.floor(b / G);
    const H4 = (k) => {
      const dx = Math.abs(k % G - tx), dz = Math.abs(Math.floor(k / G) - tz);
      return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * 1.25;
    };
    this.g[a] = 0;
    this.st[a] = st;
    this.from[a] = -1;
    this.push(a, H4(a));
    let n3 = 0, best = a, bh = H4(a), ok = false;
    const cl = this.cl;
    while (this.heap.length) {
      const k = this.pop();
      if (k === b) {
        ok = true;
        best = b;
        break;
      }
      if (cl[k] === st) continue;
      cl[k] = st;
      if (++n3 > max) break;
      const hk = H4(k);
      if (hk < bh) {
        bh = hk;
        best = k;
      }
      const x = k % G, z = Math.floor(k / G), hy = this.h[k], gk = this.g[k];
      for (let d = 0; d < 8; d++) {
        const dx = DX[d], dz = DZ[d], X = x + dx, Z = z + dz;
        if (X < 1 || Z < 1 || X >= G - 1 || Z >= G - 1) continue;
        const q = Z * G + X;
        if (cl[q] === st) continue;
        const s = this.cell(q);
        if (no(s)) continue;
        const dh = this.h[q] - hy;
        if (dh > 0.62 || dh < -2.2) continue;
        const e = this.pass(k, dx, dz);
        if (no(e)) continue;
        const c = gk + (dx && dz ? 1.414 : 1) + Math.abs(dh) * 1.5 + Math.max(cost(s), cost(e));
        if (this.st[q] !== st || c < this.g[q]) {
          this.st[q] = st;
          this.g[q] = c;
          this.from[q] = k;
          this.push(q, c + H4(q));
        }
      }
    }
    this.full = ok;
    if (!ok && bh > 26) return null;
    const cells = [];
    for (let k = best; k >= 0; k = this.from[k]) {
      cells.push(k);
      if (k === a) break;
    }
    cells.reverse();
    return this.smooth(cells, ok ? [bx, bz] : null);
  }
  wide(k) {
    const y = this.cell(k) === FREE ? this.h[k] : 1e9;
    if (y > 1e8) return false;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const q = k + j * G + i;
      if (q < 0 || q >= G * G || this.cell(q) !== FREE || Math.abs(this.h[q] - y) > 0.55) return false;
    }
    return true;
  }
  /** Bilbar väg från en parkering ut till närmaste gata. busy = rutor där andra bilar står, gates = egna grindar som öppnas på vägen. */
  exit(x, z, busy, road, gates = [], max = 5e3) {
    const a = this.idx(x, z);
    if (a < 0) return null;
    const st = ++this.stamp;
    this.heap.length = 0;
    this.hf.length = 0;
    this.g[a] = 0;
    this.st[a] = st;
    this.from[a] = -1;
    this.push(a, 0);
    let n3 = 0;
    while (this.heap.length) {
      const k = this.pop();
      if (this.cl[k] === st) continue;
      this.cl[k] = st;
      if (++n3 > max) return null;
      const i = k % G, j = Math.floor(k / G);
      if (n3 > 1 && road(i - O + 0.5, j - O + 0.5)) {
        const l = [];
        for (let q = k; q >= 0; q = this.from[q]) {
          l.push(q);
          if (q === a) break;
        }
        l.reverse();
        const o2 = [];
        for (let q = 3; q < l.length + 2; q += 3) {
          const m = l[Math.min(q, l.length - 1)];
          o2.push([m % G - O + 0.5, Math.floor(m / G) - O + 0.5]);
        }
        return o2.length ? o2 : [[i - O + 0.5, j - O + 0.5]];
      }
      for (let d = 0; d < 8; d++) {
        const X = i + DX[d], Z = j + DZ[d];
        if (X < 2 || Z < 2 || X >= G - 2 || Z >= G - 2) continue;
        const q = Z * G + X;
        if (this.cl[q] === st) continue;
        const far = Math.abs(X - a % G) + Math.abs(Z - Math.floor(a / G)) > 3, s = this.cell(q);
        let gd = 9;
        for (const e of gates) gd = Math.min(gd, Math.hypot(X - O + 0.5 - e.x, Z - O + 0.5 - e.z));
        if (s === WALL || (gd < 3 ? s === BUILT : far && !this.wide(q))) continue;
        const c = this.g[k] + (DX[d] && DZ[d] ? 1.414 : 1) * (busy.has(q) ? 9 : gd < 3 ? 1 + gd * 1.5 : this.wide(q) ? 1 : 3);
        if (this.st[q] !== st || c < this.g[q]) {
          this.st[q] = st;
          this.g[q] = c;
          this.from[q] = k;
          this.push(q, c);
        }
      }
    }
    return null;
  }
  step(p, q) {
    if (p === q) return true;
    const dx = q % G - p % G, dz = Math.floor(q / G) - Math.floor(p / G);
    return Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && this.pass(p, dx, dz) === FREE;
  }
  clear(a, b) {
    const ax = a % G + 0.5, az = Math.floor(a / G) + 0.5, bx = b % G + 0.5, bz = Math.floor(b / G) + 0.5;
    const n3 = Math.ceil(Math.hypot(bx - ax, bz - az) * 2.5);
    let ph = this.h[a], pk = a;
    for (let i = 1; i <= n3; i++) {
      const t = i / n3;
      const X = ax + (bx - ax) * t, Z = az + (bz - az) * t;
      const k = Math.floor(Z) * G + Math.floor(X);
      if (this.cell(k) !== FREE || Math.abs(this.h[k] - ph) > 0.55 || !this.step(pk, k)) return false;
      ph = this.h[k];
      pk = k;
      for (const [ox, oz] of OFF) if (!this.step(k, Math.floor(Z + oz) * G + Math.floor(X + ox))) return false;
    }
    return true;
  }
  smooth(c, end) {
    const o2 = [];
    let i = 0;
    while (i < c.length - 1) {
      let j = Math.min(c.length - 1, i + 28);
      while (j > i + 1 && !this.clear(c[i], c[j])) j = j - i > 8 ? j - 4 : j - 1;
      const k = c[j];
      o2.push([k % G - O + 0.5, Math.floor(k / G) - O + 0.5]);
      i = j;
    }
    if (end) {
      if (o2.length) o2[o2.length - 1] = end;
      else o2.push(end);
    }
    return o2;
  }
};
var OFF = [[0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]];
var DX = [1, -1, 0, 0, 1, 1, -1, -1];
var DZ = [0, 0, 1, -1, 1, -1, 1, -1];
function steerCar(c, tx, tz, want) {
  const a = wrapAngle(yawTo(c.x, c.z, tx, tz) - c.yaw), v = c.vx * fwdX(c.yaw) + c.vz * fwdZ(c.yaw);
  const mx = Math.max(-1, Math.min(1, -a * 2.4));
  const lim = want * Math.max(0.28, 1 - Math.abs(a) * 0.9);
  const d = lim - v;
  if (Math.abs(a) > 2.2 && v < 3) return { mx: -mx, mz: -0.7, b: 0 };
  return { mx, mz: d > 0 ? Math.min(1, 0.25 + d * 0.3) : d < -2 ? -0.8 : 0, b: 0 };
}

// src/shared/sim/move.ts
var TICK = 1 / 30;
var B_JUMP = 1;
var B_CROUCH = 2;
var B_SPRINT = 4;
var B_AIM = 8;
var B_FIRE = 16;
var B_RELOAD = 64;
var B_WALK = 128;
var B_HORN = 1024;
var B_DRON = 2048;
var noInput = () => ({ s: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ay: 0, ap: 0, b: 0, rt: 0 });
var newMove = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, gr: true, cr: 0, st: 1, sw: false, sp: false, mt: 0, tx: 0, ty: 0, tz: 0, jl: false, land: 0, lad: 0, tn: 0 });
var MOD0 = { speed: 1, down: false, frozen: false, noSprint: false, own: 0 };
var R = 0.32;
var STEP = 0.5;
var STAND = 1.8;
var CROUCH = 1.2;
var GRAV = 17;
var JUMP = 5.9;
var eyeH = (cr, down = false) => down ? 0.45 : 1.62 - 0.55 * cr;
var bodyH = (cr, down = false) => down ? 0.6 : STAND - (STAND - CROUCH) * cr;
var n = { x: 0, z: 0 };
var HALL = 0.46;
var UPP_V = 2.6;
var NER_V = 3.2;
var GLID_V = 5.6;
function narStege(col, x, y, z, r) {
  let b = null, bd = r;
  for (const s of col.stegar) {
    if (Math.abs(s.x - x) > r || Math.abs(s.z - z) > r || y < s.y0 - 0.6 || y > s.y1 + 0.4) continue;
    const d = Math.sqrt((s.x - x) * (s.x - x) + (s.z - z) * (s.z - z));
    if (d < bd) {
      const [lx, lz] = toLocal(s, x, z);
      bd = d;
      b = { s, lx, lz };
    }
  }
  return b;
}
function avkliv(col, s, X, Z, own3) {
  for (const [lx, lz, las] of [[0, -HALL - 0.95, -1], [0, 1 - HALL, 0], [0.92, -HALL, 0], [-0.92, -HALL, 0]]) {
    const x = s.x + lx * s.c + lz * s.s, z = s.z - lx * s.s + lz * s.c, g = col.ground(x, z, 0.16, s.y1 + 0.3, own3).y;
    if (Math.abs(g - s.y1) > 0.15 || col.ceiling(x, z, 0.24, g + 0.05, own3) < g + 1.25) continue;
    const q = { x, z };
    if (col.pushOut(q, R * 0.9, g + STEP, g + 1.25, n, own3)) continue;
    const dx = x - X, dz = z - Z, d = Math.sqrt(dx * dx + dz * dz);
    if (col.raycast(X, s.y1 + 0.9, Z, dx / d, 0, dz / d, d + 0.2, F_MOVE, own3)) continue;
    return { x, y: g + 0.01, z, las };
  }
  return null;
}
function kliv(m, col, s, own3) {
  const q = avkliv(col, s, m.x, m.z, own3);
  if (!q) return false;
  m.mt = 0.24 + (s.y1 - m.y) * 0.34;
  m.tx = q.x;
  m.ty = q.y;
  m.tz = q.z;
  m.lad = q.las;
  return true;
}
function klattra(m, i, col, mod, dt, mz, fresh) {
  const q = narStege(col, m.x, m.y, m.z, 1.6);
  if (!q || mod.down || mod.frozen) {
    m.lad = 0;
    return false;
  }
  const { s } = q, dot = fwdX(i.yaw) * s.s + fwdZ(i.yaw) * s.c;
  m.st = clamp(m.st + dt / 11, 0, 1);
  m.sp = false;
  m.cr = damp(m.cr, 0, 14, dt);
  m.land = 0;
  if (fresh) {
    m.vx = -s.s * 2.4;
    m.vz = -s.c * 2.4;
    m.vy = 1.2;
    m.gr = false;
    m.lad = -1;
    return true;
  }
  if (m.lad === 2 && mz <= 0.3) m.lad = 1;
  if (mz > 0.3 && m.lad === 1 && dot < -0.2) {
    m.lad = 0;
    m.gr = false;
    m.vy = 0;
    return false;
  }
  let v = mz > 0.3 ? m.lad === 2 || i.pitch < -0.55 ? -UPP_V : UPP_V : mz < -0.3 ? -NER_V : 0;
  if (i.b & B_CROUCH) v = -GLID_V;
  const tx = clamp(q.lx, -0.06, 0.06);
  m.x = damp(m.x, s.x + tx * s.c - HALL * s.s, 10, dt);
  m.z = damp(m.z, s.z - tx * s.s - HALL * s.c, 10, dt);
  const H4 = bodyH(m.cr);
  col.pushOut(m, R * 0.95, m.y + STEP, m.y + H4, n, mod.own);
  let y = m.y + v * dt;
  m.vx = m.vz = 0;
  m.gr = false;
  if (v > 0) {
    const c = col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own);
    y = Math.max(m.y, Math.min(y, c - H4));
    if (y > s.y1 - 0.55) {
      if (kliv(m, col, s, mod.own)) return true;
      y = Math.max(m.y, Math.min(y, s.y1 - 0.5));
    }
  } else if (v < 0) {
    const g = col.ground(m.x, m.z, R * 0.72, m.y + STEP, mod.own).y;
    if (y <= g) {
      m.y = g;
      m.vy = 0;
      m.gr = true;
      m.lad = mz > 0.3 ? -1 : 0;
      return true;
    }
    if (y < s.y0 - 0.1) {
      m.lad = 0;
      m.y = y;
      m.vy = v * 0.5;
      return true;
    }
  }
  m.vy = (y - m.y) / dt;
  m.y = y;
  return true;
}
function greppa(m, i, col, mz) {
  const q = narStege(col, m.x, m.y, m.z, 1.5);
  if (!q) return;
  const { s, lx, lz } = q;
  if (Math.abs(lx) > 0.56 || lz > 0.12) return;
  if (m.gr) {
    if (mz > 0.3 && lz > -0.8 && Math.abs(lx) < 0.5 && m.y < s.y1 - 0.4 && m.y > s.y0 - 0.5 && fwdX(i.yaw) * s.s + fwdZ(i.yaw) * s.c > 0.6) m.lad = 1;
    return;
  }
  if (m.vy > -0.4 || m.vx * m.vx + m.vz * m.vz > (s.y1 - s.y0 > 3.05 ? 46 : 25) || /* de höga stegarna får man tag i även om man springer */
  m.y > s.y1 + 0.05 || m.y < s.y0 + 0.3 || lz < (m.y > s.y1 - 0.9 ? -1.1 : -0.75)) return;
  m.lad = mz > 0.3 && m.y > s.y1 - 0.6 ? 2 : 1;
  m.vy = 0;
}
var LINA = 10;
var LIN_V = 12.5;
function akLina(m, col, mod, dt, fresh) {
  const l = col.linor[m.lad - LINA];
  if (!l || mod.down || mod.frozen || fresh) {
    m.lad = 0;
    m.gr = false;
    return false;
  }
  let s = (m.x - l.ax) * l.ux + (m.z - l.az) * l.uz, v = m.vx * l.ux + m.vz * l.uz;
  const fel = m.y - linY(l, s) + LIN_FOT;
  const slut = l.L - LIN_AV, mal = Math.min(LIN_V, Math.sqrt(Math.max(0, slut - s)) * 3.4 + 1.2);
  v = v < mal ? Math.min(mal, v + 7.5 * dt) : damp(v, mal, 9, dt);
  s = s < LIN_PA - 0.02 ? Math.min(LIN_PA, s + Math.max(v, 5.5) * dt) : s + v * dt;
  const y = linY(l, s) - LIN_FOT, u = damp((m.z - l.az) * l.ux - (m.x - l.ax) * l.uz, 0, 9, dt), Y = y + damp(fel, 0, 9, dt);
  m.x = l.ax + l.ux * s - l.uz * u;
  m.z = l.az + l.uz * s + l.ux * u;
  m.vy = (Y - m.y) / dt;
  m.y = Y;
  m.vx = l.ux * v;
  m.vz = l.uz * v;
  m.gr = m.sp = m.sw = false;
  m.land = 0;
  m.mt = 0;
  m.cr = damp(m.cr, 0, 14, dt);
  m.st = clamp(m.st + dt / 9, 0, 1);
  if (s >= slut - 0.06) {
    m.lad = 0;
    m.vy = 0;
  }
  return true;
}
function taLina(m, col, i) {
  const l = col.linor[i];
  if (!l) return;
  m.lad = LINA + i;
  m.vx = l.ux * 1.5;
  m.vz = l.uz * 1.5;
  m.vy = 0;
  m.gr = m.sp = false;
  m.mt = 0;
}
var UTKLIV = 1.05;
var REGLAD = 1.92;
function schakt(m, i, g, mod, dt, mz) {
  const s = g.langs(m.x, m.z), A = s < g.L / 2, k = A ? 0 : g.L, dot = (fwdX(i.yaw) * g.ux + fwdZ(i.yaw) * g.uz) * (A ? -1 : 1), y1 = g.lucka(s), fl = g.golv(k);
  m.st = clamp(m.st + dt / 11, 0, 1);
  m.sp = false;
  m.land = 0;
  m.vx = m.vz = 0;
  m.gr = false;
  m.cr = damp(m.cr, 0, 14, dt);
  m.x = damp(m.x, g.px(k, 0), 10, dt);
  m.z = damp(m.z, g.pz(k, 0), 10, dt);
  const v = mod.down || mod.frozen ? -GLID_V : m.lad === 2 ? -GLID_V * 0.72 : i.b & B_CROUCH ? -GLID_V : mz > 0.3 ? dot > -0.2 ? UPP_V : -NER_V : mz < -0.3 ? -NER_V : 0;
  const y = m.y + v * dt;
  if (y <= fl) {
    m.y = fl;
    m.vy = 0;
    m.gr = true;
    m.lad = mz > 0.3 && dot > 0 ? -1 : 0;
    return true;
  }
  if (v > 0 && (mod.las ?? 0) & (A ? 1 : 2) && y > y1 - REGLAD) {
    m.vy = 0;
    m.y = Math.max(m.y, y1 - REGLAD);
    return true;
  }
  if (v > 0 && y > y1 - UTKLIV) {
    m.tn = 0;
    m.lad = 0;
    m.mt = 0.3;
    m.tx = g.px(k, 0);
    m.ty = y1 + 0.01;
    m.tz = g.pz(k, 0);
    m.vy = 0;
    return true;
  }
  m.vy = v;
  m.y = y;
  return true;
}
function gangSteg(m, g, dt) {
  m.x += m.vx * dt;
  m.z += m.vz * dt;
  let s = g.langs(m.x, m.z), u = g.sida(m.x, m.z);
  const [lo, hi] = g.oppen(s), W = GANG_B - R;
  const a = clamp(s, lo + R * 0.9, Math.max(lo + R * 0.9, hi - R)), b = clamp(u, -W, W);
  if (a !== s) {
    const d = m.vx * g.ux + m.vz * g.uz;
    m.vx -= g.ux * d;
    m.vz -= g.uz * d;
    s = a;
  }
  if (b !== u) {
    const d = m.vz * g.ux - m.vx * g.uz;
    m.vx += g.uz * d;
    m.vz -= g.ux * d;
    u = b;
  }
  m.x = g.px(s, u);
  m.z = g.pz(s, u);
  m.y = g.golv(s);
  m.vy = 0;
  m.gr = true;
  m.sw = false;
  m.land = 0;
}
function stepMove(m, i, col, mod = MOD0, dt = TICK) {
  if (mod.sit) {
    m.vx = m.vy = m.vz = 0;
    m.gr = true;
    m.sp = false;
    m.mt = 0;
    m.jl = (i.b & B_JUMP) !== 0;
    return;
  }
  if (m.mt > 0) {
    const k = Math.min(1, dt / m.mt);
    m.mt = Math.max(0, m.mt - dt);
    const up = m.ty - m.y;
    if (up > 0.04) {
      m.y += up * Math.min(1, k * 1.9);
      m.x += (m.tx - m.x) * k * 0.25;
      m.z += (m.tz - m.z) * k * 0.25;
    } else {
      m.x += (m.tx - m.x) * k;
      m.z += (m.tz - m.z) * k;
      m.y = m.ty;
    }
    m.vx = m.vy = m.vz = 0;
    if (m.mt === 0) {
      m.x = m.tx;
      m.y = m.ty;
      m.z = m.tz;
      m.gr = true;
    }
    return;
  }
  const jump = (i.b & B_JUMP) !== 0, fresh = jump && !m.jl;
  m.jl = jump;
  let mx = clamp(i.mx, -1, 1), mz = clamp(i.mz, -1, 1);
  const l = Math.hypot(mx, mz);
  if (l > 1) {
    mx /= l;
    mz /= l;
  }
  if (mod.frozen) mx = mz = 0;
  const G2 = m.tn ? col.gangar.find((q) => q.id === m.tn) : void 0;
  if (m.tn && !G2) {
    m.vx = m.vy = m.vz = 0;
    return;
  }
  if (m.lad >= LINA) {
    if (akLina(m, col, mod, dt, fresh)) return;
  } else if (G2) {
    const s = G2.langs(m.x, m.z), dot = (fwdX(i.yaw) * G2.ux + fwdZ(i.yaw) * G2.uz) * (s < G2.L / 2 ? -1 : 1);
    if (m.lad < 0 && !(mz > 0.3 && dot > 0.2)) m.lad = 0;
    if (m.lad < 0) mz = 0;
    if (m.lad === 0 && mz > 0.3 && dot > 0.6 && !mod.down && G2.schakt(s) < SCHAKT && Math.abs(G2.sida(m.x, m.z)) < SCHAKT) m.lad = 1;
    if (m.lad > 0 && schakt(m, i, G2, mod, dt, mz)) return;
  } else if (mod.lad && col.stegar.length) {
    if (m.lad < 0) {
      const q = mz > 0.3 ? narStege(col, m.x, m.y, m.z, 1.7) : null;
      if (q && fwdX(i.yaw) * q.s.s + fwdZ(i.yaw) * q.s.c > 0.2) mz = 0;
      else if (m.gr) m.lad = 0;
    }
    if (m.lad === 0 && !mod.down && !m.sw) greppa(m, i, col, mz);
    if (m.lad > 0 && klattra(m, i, col, mod, dt, mz, fresh)) return;
  } else m.lad = 0;
  let want = (i.b & B_CROUCH) !== 0 && !m.sw ? 1 : 0;
  if (mod.down) want = 1;
  if (!G2 && want === 0 && m.cr > 0.01 && col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own) < m.y + STAND) want = 1;
  m.cr = Math.abs(want - m.cr) < 0.01 ? want : damp(m.cr, want, 14, dt);
  const moving = Math.hypot(mx, mz) > 0.1, fwd = mz > 0.3;
  const sprint = (i.b & B_SPRINT) !== 0 && fwd && moving && !mod.noSprint && !mod.down && want === 0 && !(i.b & B_AIM) && m.st > 0.02 && !m.sw && (m.sp || m.st > 0.18);
  m.sp = sprint;
  m.st = clamp(m.st + (sprint ? -dt / 14 : dt / (moving ? 11 : 6)), 0, 1);
  let sp = mod.down ? 0.75 : sprint ? 6.5 : want ? 2.1 : i.b & B_AIM ? 2.7 : i.b & B_WALK ? 2 : 4.3;
  if (mz < -0.1) sp *= 0.8;
  sp *= mod.speed;
  const water = WATER_Y - 1.15;
  const fx = fwdX(i.yaw), fz = fwdZ(i.yaw);
  let wx = (fx * mz - fz * mx) * sp, wz = (fz * mz + fx * mx) * sp;
  if (m.sw) {
    wx *= 0.55;
    wz *= 0.55;
  }
  const acc2 = m.gr || m.sw ? moving ? 13 : 11 : 2.2;
  m.vx = damp(m.vx, wx, acc2, dt);
  m.vz = damp(m.vz, wz, acc2, dt);
  if (G2) {
    gangSteg(m, G2, dt);
    return;
  }
  if (fresh && !mod.down && !mod.frozen) {
    const reach = m.sw ? 3.4 : 1.75;
    const px = m.x + fx * 0.75, pz = m.z + fz * 0.75;
    const g2 = col.ground(px, pz, 0.16, m.y + reach, mod.own);
    const h = g2.y - m.y;
    if (h > (m.sw ? 0.6 : 0.95) && (mz > 0.1 || m.sw) && col.ceiling(px, pz, 0.24, g2.y + 0.05, mod.own) > g2.y + 1.25 && col.ceiling(m.x, m.z, 0.2, m.y + 1.2, mod.own) > g2.y + 0.9) {
      m.mt = m.sw ? 0.7 : 0.28 + h * 0.18;
      m.tx = px;
      m.ty = g2.y + 0.01;
      m.tz = pz;
      return;
    }
    if (m.gr && m.cr < 0.6) {
      m.vy = JUMP;
      m.gr = false;
      m.st = Math.max(0, m.st - 0.05);
    }
  }
  const v = Math.hypot(m.vx, m.vz), steps = Math.max(1, Math.ceil(v * dt / 0.22)), sd = dt / steps, H4 = bodyH(m.cr, mod.down);
  for (let k = 0; k < steps; k++) {
    m.x += m.vx * sd;
    m.z += m.vz * sd;
    if (col.pushOut(m, R, m.y + STEP, m.y + H4, n, mod.own)) {
      const nl = Math.hypot(n.x, n.z);
      if (nl > 0.01) {
        const nx = n.x / nl, nz = n.z / nl, d = m.vx * nx + m.vz * nz;
        if (d < 0) {
          m.vx -= nx * d;
          m.vz -= nz * d;
        }
      }
    }
  }
  m.x = clamp(m.x, -296, 296);
  m.z = clamp(m.z, -292, 290);
  const was = m.gr;
  const g = col.ground(m.x, m.z, R * 0.72, m.y + STEP + 0.05, mod.own);
  if (m.sw || g.y < water && m.y < water + 0.25) {
    m.sw = g.y < water - 0.05;
    if (m.sw) {
      m.y = damp(m.y, water, 5, dt);
      m.vy = 0;
      m.gr = false;
      m.land = 0;
      return;
    }
  }
  m.vy -= GRAV * dt;
  m.y += m.vy * dt;
  m.gr = false;
  if (m.vy > 0) {
    const c = col.ceiling(m.x, m.z, R * 0.8, m.y + 0.9, mod.own);
    if (m.y + H4 > c) {
      m.y = c - H4;
      m.vy = 0;
    }
  }
  const snap = was && m.vy <= 0 ? 0.42 : 1e-3;
  if (m.y <= g.y + snap && m.vy <= 0.01) {
    if (!was && m.vy < -9) m.land = Math.max(m.land, -m.vy * (g.s && (g.s.f & F_MJUK || g.s.mat === "cloth" || g.s.mat === "grass") ? 0.5 : 1));
    m.y = g.y;
    m.vy = 0;
    m.gr = true;
  }
  if (m.gr && g.s && g.s.f & F_BRANT) {
    const q = g.s, k = q.slope > 0 ? -1 : 1, dx = q.s * k, dz = q.c * k, u = m.vx * dx + m.vz * dz;
    if (u < 0) {
      m.x -= dx * u * dt;
      m.z -= dz * u * dt;
      m.vx -= dx * u;
      m.vz -= dz * u;
    }
    m.vx += dx * 13 * dt;
    m.vz += dz * 13 * dt;
    m.gr = false;
    return;
  }
  if (m.gr && !g.s) {
    const e = 0.5, hx = (col.height(m.x - e, m.z) - col.height(m.x + e, m.z)) / (2 * e), hz = (col.height(m.x, m.z - e) - col.height(m.x, m.z + e)) / (2 * e), s = Math.hypot(hx, hz);
    if (s > 1.15) {
      m.vx += hx / s * 26 * dt;
      m.vz += hz / s * 26 * dt;
    }
  }
}

// src/shared/sim/tunnel.ts
var GRAV2 = { pick: 0.45, ram: 0.3, rock: 0.2, crowbar: 0.2, axe: 0.18, hammer: 0.14, bat: 0.06, baton: 0.06, knife: 0.04 };
var OPPEN = 1.4;
var andar = (w2, g) => {
  const a = w2.deps.get(g.id);
  return [a, a?.lk ? w2.deps.get(a.lk) : void 0];
};
var gangAv = (w2, d) => d.lk ? w2.col.gangar.find((g) => g.id === Math.min(d.id, d.lk)) : void 0;
var gangHos = (w2, a) => a.mv.tn ? w2.col.gangar.find((g) => g.id === a.mv.tn) : void 0;
function lagg(w2, p, q) {
  const [a, b] = p.id < q.id ? [p, q] : [q, p];
  const g = new Gang(a.id, [a.x, a.y, a.z], [b.x, b.y, b.z], (x, z) => w2.col.height(x, z));
  g.da = a.dug ?? GROP;
  g.db = b.dug ?? GROP;
  w2.col.gangar.push(g);
}
function knyt(w2, d, by) {
  d.v = w2.col.ground(d.x, d.z, 0.1, d.y + 0.1).s ? 0 : 1;
  d.dug = 0;
  const q = gangPar({ deps: w2.deps.values() }, d.x, d.z, d.id);
  w2.mark("D", d.id);
  if (!q) {
    if (by) w2.toast(by, "S\xE4tt en lucka till, 6 till 45 meter bort", "info");
    return;
  }
  const o2 = q.d;
  d.lk = o2.id;
  o2.lk = d.id;
  d.dug = o2.dug = GROP;
  lagg(w2, d, o2);
  w2.mark("D", o2.id);
  if (by) w2.toast(by, `Luckorna h\xF6r ihop. Kl\xE4ttra ner och gr\xE4v ${Math.round(q.l - 2 * GROP)} meter med hackan.`, "good");
}
function gangarnaIn(w2) {
  w2.col.gangar = [];
  for (const d of w2.deps.values()) {
    if (d.k !== "tunnel" || !d.lk) continue;
    const o2 = w2.deps.get(d.lk);
    if (o2?.lk !== d.id) {
      d.lk = void 0;
      d.dug = 0;
    } else if (d.id < o2.id) lagg(w2, d, o2);
    d.on = false;
  }
}
function rasa(w2, d) {
  const g = gangAv(w2, d);
  if (!g) return;
  const o2 = w2.deps.get(d.lk), e = o2 ?? d;
  w2.col.gangar.splice(w2.col.gangar.indexOf(g), 1);
  if (o2) {
    o2.lk = void 0;
    o2.dug = 0;
    w2.mark("D", o2.id);
  }
  for (const c of w2.conts.values()) if (c.k === "bag" && g.inne(c.x, c.y + 0.2, c.z)) {
    c.x = e.x + (w2.rng.next() - 0.5);
    c.z = e.z + (w2.rng.next() - 0.5);
    c.y = w2.col.ground(c.x, c.z, 0.2, e.y + 0.6).y;
    w2.mark("C", c.id);
  }
  for (const a of w2.actors.values()) if (a.mv.tn === g.id) {
    const st = a.mv.st;
    a.mv = newMove(e.x, e.y + 0.02, e.z);
    a.mv.st = st;
    a.tn = 0;
    a.act = null;
    w2.toast(a, "Tunneln rasade. Du hann precis ut!", "bad");
  }
  for (const q of [d, e]) {
    w2.fx("dust", q.x, q.y + 0.3, q.z, 60);
    w2.snd("rockbreak", q.x, q.y, q.z, 40);
  }
}
function upp(w2, d) {
  d.t = w2.t + OPPEN;
  if (d.on) return;
  d.on = true;
  w2.mark("D", d.id);
  w2.snd("luckatra", d.x, d.y + 0.2, d.z, 18);
}
function gaNer(w2, a, d) {
  const g = gangAv(w2, d), m = a.mv;
  if (!g || m.tn || a.car || a.sits || a.st !== OK) return false;
  if (dist2(m.x, m.z, d.x, d.z) > 3.2 || Math.abs(m.y - d.y) > 1.6) return false;
  m.tn = a.tn = g.id;
  m.lad = 2;
  m.x = d.x;
  m.z = d.z;
  m.y = d.y - 0.9;
  m.vx = m.vz = 0;
  m.vy = -3;
  m.gr = m.sw = m.sp = false;
  m.mt = 0;
  m.land = 0;
  a.emote = 0;
  a.rel = 0;
  a.act = null;
  const s = d.id === g.id ? 1 : -1;
  a.yaw = Math.atan2(-g.ux * s, -g.uz * s);
  upp(w2, d);
  if (a.team === COP) hitta(w2, d, a);
  else sedd(w2, a, d);
  return true;
}
function sedd(w2, a, d) {
  if (d.hitt || a.team === COP) return;
  for (const c of w2.players(COP)) if (c.st === OK && dist2(c.mv.x, c.mv.z, d.x, d.z) < 40 && w2.facing(c, d.x, d.z, 0.1) && w2.col.los(c.mv.x, w2.eye(c).y, c.mv.z, d.x, d.y + 0.9, d.z)) {
    hitta(w2, d, c);
    return;
  }
}
function hitta(w2, d, by) {
  if (d.hitt) return;
  d.hitt = true;
  if (d.v === 1) d.v = 2;
  w2.mark("D", d.id);
  w2.toast(by, "Du hittade en tunnellucka!", "good");
  const at = w2.place(d.x, d.z);
  w2.team(COP, `Tunnel hittad vid ${at}`, "cop", "Sambandscentralen");
  w2.emit({ e: "ping", tm: COP, x: d.x, y: d.y, z: d.z, k: "tip", r: 0 });
  w2.team(CRIME, `Polisen har hittat er tunnellucka vid ${at}`, "bad");
  w2.snd("harvest", d.x, d.y, d.z, 14);
  if (d.v) w2.fx("leaves", d.x, d.y + 0.1, d.z, 30);
  const o2 = d.lk ? w2.deps.get(d.lk) : void 0;
  for (const b of w2.bases) if ([d, o2].some((q) => q && dist2(b.x, b.z, q.x, q.z) < b.r + 4)) {
    addEv(w2, b, 20, "syn");
    break;
  }
}
function gangLas(w2, a) {
  if (!a.mv.tn || a.team !== COP) return 0;
  const g = gangHos(w2, a);
  if (!g) return 0;
  const [p, q] = andar(w2, g), l = (d) => !!d && !d.v && !raidOn(w2, d);
  return (l(p) ? 1 : 0) | (l(q) ? 2 : 0);
}
function gangKoll(w2, a) {
  const m = a.mv, was = a.tn;
  a.tn = m.tn;
  if (was && !m.tn) {
    const g2 = w2.col.gangar.find((q2) => q2.id === was);
    if (!g2 || m.mt <= 0) return;
    const [p, q] = andar(w2, g2), d2 = g2.langs(m.x, m.z) < g2.L / 2 ? p : q;
    if (!d2) return;
    upp(w2, d2);
    if (a.team === COP) hitta(w2, d2, a);
    else sedd(w2, a, d2);
    return;
  }
  if (m.lad <= 0) return;
  const g = gangHos(w2, a);
  if (!g) return;
  const A = g.langs(m.x, m.z) < g.L / 2, y1 = A ? g.ay : g.by;
  if (m.y < y1 - REGLAD - 0.06) return;
  const d = andar(w2, g)[A ? 0 : 1];
  if (!d) return;
  if (gangLas(w2, a) & (A ? 1 : 2)) {
    if (m.vy >= 0 && w2.t > (a.lucT ?? 0)) {
      a.lucT = w2.t + 4;
      w2.snd("luckatra", d.x, d.y, d.z, 9, 0.5);
      w2.toast(a, "Luckan \xE4r reglad inifr\xE5n. Ni beh\xF6ver en husrannsakan.", "cop");
    }
    return;
  }
  if (m.y < y1 - 1.72) return;
  upp(w2, d);
  if (a.team === COP) hitta(w2, d, a);
  else if (w2.tick % 5 === 0) sedd(w2, a, d);
}
function stepTunnlar(w2) {
  for (const g of w2.col.gangar) for (const d of andar(w2, g)) if (d?.on && w2.t > d.t) {
    if ([...w2.actors.values()].some((a) => a.mv.tn === g.id && a.mv.lad > 0 && a.mv.y > d.y - 2 && dist2(a.mv.x, a.mv.z, d.x, d.z) < 1)) {
      d.t = w2.t + 0.5;
      continue;
    }
    d.on = false;
    w2.mark("D", d.id);
    w2.snd("luckatra", d.x, d.y + 0.2, d.z, 14, 0.7);
  }
}
function grav(w2, a, h, k) {
  const g = h.gang, A = g.oppen(g.langs(a.mv.x, a.mv.z))[0] < 0, was = Math.floor(g.da + g.db), kvar = g.L - g.da - g.db;
  let n3 = Math.min(kvar, GRAV2[k] ?? 0.03);
  if (kvar - n3 < 0.45) n3 = kvar;
  if (A) g.da += n3;
  else g.db += n3;
  const [p, q] = andar(w2, g);
  if (p) {
    p.dug = g.da;
    w2.mark("D", p.id);
  }
  if (q) {
    q.dug = g.db;
    w2.mark("D", q.id);
  }
  w2.snd("grav", h.x, h.y, h.z, 16);
  w2.fx("jord", h.x, h.y, h.z, 24, { dx: h.nx, dz: h.nz });
  const nu = Math.floor(g.da + g.db);
  if (nu > was) w2.giveOrDrop(a, "stone", 3 * (nu - was));
  a.stats.built += nu > was ? 1 : 0;
  if (!g.klar) return;
  w2.snd("rockbreak", h.x, h.y, h.z, 40);
  w2.fx("dust", h.x - h.nx * 0.4, h.y - 0.4, h.z - h.nz * 0.4, 40);
  w2.team(a.team, a.team === CRIME ? `Genombrott! Tunneln \xE4r klar, ${Math.round(g.L)} meter.` : "Genombrott! Tunneln \xE4r \xF6ppen hela v\xE4gen.", "good");
}
function luckUse(w2, a, d, add) {
  const g = gangAv(w2, d), y = d.y + 0.1, own3 = d.team === a.team;
  if (own3) {
    if (!g) add("info", d.id, "Tunnellucka utan utg\xE5ng", 0, d.x, y, d.z, 2.5, 0.6, { sub: "S\xE4tt en lucka till, 6 till 45 meter bort" });
    else add("tunnel", d.id, "Kl\xE4ttra ner", 0, d.x, y, d.z, 2.6, 0.7, { sub: (g.klar ? `${Math.round(g.L)} meter till andra \xE4nden` : `Gr\xE4vd ${Math.floor(g.da + g.db)} av ${Math.round(g.L)} meter`) + (d.hitt ? ". Polisen k\xE4nner till luckan!" : ""), bad: !!d.hitt });
    return;
  }
  if (a.team !== COP) return;
  if (!d.hitt) {
    add("sok", d.id, d.v ? "Unders\xF6k marken" : "Unders\xF6k golvet", 2.2, d.x, y, d.z, 2.5, 0.7);
    return;
  }
  if (heldK(a) === "ram" || !g) add("riv", d.id, "Sl\xE5 s\xF6nder luckan", 3, d.x, y, d.z, 2.6, 0.7, { sub: "D\xE5 rasar tunneln" });
  else add("tunnel", d.id, "Kl\xE4ttra ner", 0.8, d.x, y, d.z, 2.6, 0.7, { sub: "Med murbr\xE4ckan i handen sl\xE5r du s\xF6nder luckan i st\xE4llet" });
}
function gangUse(w2, a, add) {
  const g = gangHos(w2, a);
  if (!g || g.klar || a.mv.lad > 0) return;
  const s = g.langs(a.mv.x, a.mv.z), [lo, hi] = g.oppen(s), f = lo < 0 ? hi : lo;
  if (Math.abs(s - f) > 2.4) return;
  add("info", g.id, (GRAV2[heldK(a)] ?? 0) > 0.1 ? "Hugg f\xF6r att gr\xE4va vidare" : "Ta fram hackan och gr\xE4v vidare", 0, g.px(f, 0), g.golv(f) + 1.3, g.pz(f, 0), 3, 1.3, { sub: `${Math.floor(g.da + g.db)} av ${Math.round(g.L)} meter klara` });
}
function narLucka(w2, a) {
  const g = gangHos(w2, a);
  if (!g) return null;
  const [p, q] = andar(w2, g);
  return (g.langs(a.mv.x, a.mv.z) < g.L / 2 ? p : q) ?? null;
}

// src/shared/sim/hus.ts
var VAKT = ["T\xE4nder f\xF6r alla", "T\xE4nder f\xF6r fr\xE4mlingar", "Sl\xE4cker f\xF6r fr\xE4mlingar"];
var VAKT_R = 8;
var VAKT_T = 10;
function ser(w2, d) {
  const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), x = d.x + nx * 0.12, y = d.y + 0.16, z = d.z + nz * 0.12;
  for (const a of w2.actors.values()) {
    if (a.kind !== "pl" || a.gone || a.mv.tn || d.v && a.team === d.team || a.st !== OK && a.st !== DOWN) continue;
    const dx = a.mv.x - x, dy = a.mv.y + 1 - y, dz = a.mv.z - z, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < VAKT_R && (l < 1.2 || dx * nx + dz * nz > 0.08 * l) && w2.col.los(x, y, z, a.mv.x, a.mv.y + (a.st === DOWN ? 0.35 : 1.1), a.mv.z, F_SIGHT)) return true;
  }
  return false;
}
function vakter(w2, dt) {
  let om = false;
  for (const d of w2.deps.values()) {
    if (d.k !== "sensor") continue;
    d.t = ser(w2, d) ? VAKT_T : Math.max(0, d.t - dt);
    const p = d.t > 0 !== (d.v === 2) ? 1 : 0;
    if (p === d.p) continue;
    d.p = p;
    om = true;
    w2.mark("D", d.id);
    w2.snd("rela", d.x, d.y, d.z, 9);
  }
  if (om) power(w2);
}
function vaktLage(w2, a, d) {
  d.v = ((d.v ?? 0) + 1) % VAKT.length;
  d.t = 0;
  w2.mark("D", d.id);
  w2.snd("switch", d.x, d.y, d.z, 8);
  w2.toast(a, VAKT[d.v], "info");
  vakter(w2, 0);
}
var SLACKS = /* @__PURE__ */ new Set(["growlamp", "sprinkler", "lampc", "neon", "stereo", "tvset", "disco", "flood", "rig", "pc", "gen", "still", "packer", "fan", "ac", "rorpump", "skord", "dorrm"]);
var PANIK_R = 25;
function panik(w2, a, d) {
  if (w2.t < d.t) return;
  d.t = w2.t + 0.6;
  if (!d.v) {
    d.v = 1;
    d.av = [];
    for (const o2 of w2.deps.values()) {
      if (o2.team !== d.team || Math.abs(o2.y - d.y) > 12 || Math.hypot(o2.x - d.x, o2.z - d.z) > PANIK_R) continue;
      if (SLACKS.has(o2.k)) {
        if (o2.on) {
          o2.on = false;
          d.av.push(o2.id);
          w2.mark("D", o2.id);
        }
      } else if (o2.k === "saljlucka") {
        if (o2.on) {
          luckaOm(w2, o2, false);
          d.av.push(o2.id);
        }
      } else if (DEPLOY[o2.k].use === "door" && o2.on) toggleDoor(w2, o2, false);
    }
    w2.team(d.team, `${a.name} slog p\xE5 panikknappen. Allt \xE4r sl\xE4ckt och st\xE4ngt.`, "bad");
    w2.snd("panik", d.x, d.y, d.z, 26);
  } else {
    d.v = 0;
    for (const id of d.av ?? []) {
      const o2 = w2.deps.get(id);
      if (o2 && !o2.on) {
        if (o2.k === "saljlucka") luckaOm(w2, o2, true);
        else {
          o2.on = true;
          w2.mark("D", id);
        }
      }
    }
    d.av = void 0;
    w2.team(d.team, "Huset \xE4r ig\xE5ng igen", "good");
    w2.snd("panikpa", d.x, d.y, d.z, 22);
  }
  w2.mark("D", d.id);
  power(w2);
}
var BRINNER = { cloth: 5, bud: 6, weed: 6, pack: 4, seed: 10, dirty: 3e3, potato: 3, sugar: 3, evid: 1, bandage: 1, mask: 0.5, bag: 0.4, plan: 1, bat: 0.2, vest1: 0.2 };
var FLAMMAR = { fuel: 5, moon: 1, powder: 15, molotov: 1 };
var VED_T = 1.6;
var VARME_R = 3.2;
var brinner = (k) => BRINNER[k] ?? FLAMMAR[k] ?? (DEPLOY[k] && !DEPLOY[k].el && (DEPLOY[k].mat === "wood" || DEPLOY[k].mat === "cloth") ? 0.35 : 0);
function elda(w2, d) {
  bal(w2, d);
  const v = grasrok(d) ? 1 : 0;
  if (v !== (d.v ?? 0)) {
    d.v = v;
    w2.mark("D", d.id);
  }
}
function bal(w2, d) {
  const s = d.s, forut = d.p;
  if (d.t > 0) d.t -= 1;
  if (d.on && d.t <= 0 && take(s, "wood", 1)) d.t = Math.max(0, d.t) + VED_T;
  d.p = d.on && d.t > 0 ? 1 : 0;
  if (d.p !== forut) {
    w2.mark("D", d.id);
    if (d.p) w2.snd("whoosh", d.x, d.y + 0.5, d.z, 12, 0.4);
  }
  if (!d.p) return;
  const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), x = d.x + nx * 0.4, y = d.y + 0.5, z = d.z + nz * 0.4;
  let flamma = false;
  for (let i = 0; i < s.length; i++) {
    const q = s[i], r = q && q.k !== "wood" ? brinner(q.k) : 0;
    if (!q || !r) continue;
    const n3 = Math.min(q.n, r >= 1 ? r : w2.rng.chance(r) ? 1 : 0);
    if (!n3) continue;
    if (FLAMMAR[q.k]) flamma = true;
    q.n -= n3;
    if (q.n <= 0) s[i] = null;
  }
  if (flamma) {
    w2.fx("sparks", x, y, z, 40);
    w2.snd("whoosh", x, y, z, 26);
  }
  for (const a of w2.actors.values()) {
    if (a.kind !== "pl" || a.st !== OK || a.car || Math.abs(a.mv.y - d.y) > 1.6) continue;
    const l = Math.hypot(a.mv.x - x, a.mv.z - z);
    if (l > VARME_R || !w2.col.los(x, y, z, a.mv.x, a.mv.y + 1.1, a.mv.z, F_SIGHT, d.id)) continue;
    if (flamma && l < 1.9) w2.hurt(a, 14, null, "fire", { raw: true });
    else if (a.hurtT > 4 && a.hp < 100) a.hp = Math.min(100, a.hp + 1.5);
  }
}
var grasrok = (d) => d.k === "kamin" && d.p > 0 && d.s.some((q) => q && (q.k === "bud" || q.k === "weed" || q.k === "pack"));
var HANGER = Object.values(ITEMS).filter((i) => i.cat === "gun" || i.cat === "melee" || i.cat === "tool").map((i) => i.k);
var vapenSyns = (d) => d.k === "vapen" && d.s.some((q) => q && (ITEMS[q.k]?.hot ?? 0) >= 600);
function vapenUse(a, d, add) {
  const it = held(a), kan = it && HANGER.includes(it.k);
  d.s.forEach((q, i) => {
    const [x, y, z] = krok(d, i);
    if (q) add("ner", d.id, `Ta ner ${itemName(q.k)}`, 0, x, y, z, 2.9, 0.26, { arg: i });
    else if (kan) add("upp", d.id, `H\xE4ng upp ${itemName(it.k)}`, 0, x, y, z, 2.9, 0.26, { arg: i });
  });
  add("open", d.id, "Vapenv\xE4gg", 0, d.x, d.y, d.z, 2.9, 1);
}
function vapenTa(w2, a, d, i) {
  const q = d.s[i];
  if (!q) return;
  const n3 = q.n;
  if (a.sel >= 0 && a.sel < 6 && !a.inv[a.sel]) {
    a.inv[a.sel] = q;
    d.s[i] = null;
    a.draw = 0.35;
    a.rel = 0;
  } else {
    const kvar = give(a, q.k, q.n, q.d, q.m);
    if (kvar) {
      q.n = kvar;
      w2.toast(a, "Ryggs\xE4cken \xE4r full", "bad");
    } else d.s[i] = null;
    if (kvar === n3) return;
  }
  w2.emit({ e: "got", to: a.id, k: q.k, n: 1 });
  w2.emit({ e: "_inv", id: a.id });
  w2.mark("D", d.id);
  w2.snd("hakaner", d.x, d.y, d.z, 10);
}
function vapenHang(w2, a, d, i) {
  const it = held(a);
  if (!it || d.s[i] || !HANGER.includes(it.k)) return;
  d.s[i] = it;
  a.inv[a.sel] = null;
  a.rel = 0;
  a.ads = 0;
  w2.emit({ e: "_inv", id: a.id });
  w2.mark("D", d.id);
  w2.snd("haka", d.x, d.y, d.z, 10);
}

// src/shared/data/ror.ts
var ROR_MAX = 12;
var PUMP_R = 14;
var ROR_UT = 3;
var ROR_IN = 4;
var lada = { in: "*", ut: "*", full: 99 };
var ROR = {
  dryer: { in: ["bud"], ut: ["weed"], full: 3 },
  packer: { in: ["weed"], ut: ["pack"], full: 3 },
  still: { in: ["potato", "sugar"], ut: ["moon"], full: 2 },
  skord: { in: ["seed"], ut: ["bud", "seed"], full: 1 },
  gen: { in: ["fuel"], ut: null, full: 2 },
  rig: { in: ["gpu"], ut: null, full: 1 },
  trap: { in: ["a12"], ut: null, full: 1 },
  kamin: { in: ["wood"], ut: null, full: 2 },
  cupboard: { in: ["wood", "stone", "metal", "tech"], ut: null, full: 3 },
  lastare: { in: "*", ut: null, full: 99 },
  /* luckan får bara lite i taget, så att det mesta ligger i säkerhet */
  saljlucka: { in: Object.keys(LUCKA_VAROR), ut: ["dirty"], full: 0.4, fack: LUCKA_PLATS },
  box1: lada,
  box2: lada,
  safebox: lada,
  shelf: lada
};
function rorVad(a, b) {
  const u = ROR[a]?.ut, i = ROR[b]?.in;
  if (!u || !i) return null;
  if (u === "*") return i;
  if (i === "*") return u;
  const o2 = u.filter((k) => i.includes(k));
  return o2.length ? o2 : null;
}
var rorTakt = (k) => {
  const s = ITEMS[k]?.stack ?? 1;
  return s > 5e3 ? 1e3 : s >= 500 ? 25 : s >= 200 ? 8 : s >= 50 ? 4 : 1;
};
var FLER = { pack: "weedp\xE5sar", gpu: "grafikkort", seed: "fr\xF6n", dirty: "pengar" };
var rorTxt = (v) => v === "*" ? "allt" : v ? v.map((k) => FLER[k] ?? itemName(k).toLowerCase()).join(", ").replace(/, ([^,]*)$/, " och $1") : "ingenting";
var BEST = { dryer: "torkst\xE4llningen", packer: "packbordet", still: "hembr\xE4nningsapparaten", skord: "sk\xF6rdearmen", gen: "elverket", rig: "riggen", trap: "sj\xE4lvskottet", kamin: "kaminen", cupboard: "byggsk\xE5pet", lastare: "lastr\xF6ret", saljlucka: "s\xE4ljluckan", box1: "tr\xE4l\xE5dan", box2: "den stora l\xE5dan", safebox: "kassask\xE5pet", shelf: "bokhyllan" };
var rorNamn = (k) => BEST[k] ?? (DEPLOY[k]?.n ?? k).toLowerCase();
var versal = (s) => s[0].toUpperCase() + s.slice(1);

// src/shared/world/sitsar.ts
var H3 = Math.PI / 2;
var RITAD = 0.46;
var rund = (n3, r, a, h = RITAD) => Array.from({ length: n3 }, (_, i) => {
  const v = a(i);
  return [Math.sin(v) * r, Math.cos(v) * r, -Math.sin(v), -Math.cos(v), h];
});
var rad = (n3, x, z, h) => Array.from({ length: n3 }, (_, i) => [x(i), z, 0, 1, h]);
var MOBLER = {
  bench: () => rad(2, (i) => i ? -0.42 : 0.42, 0, RITAD),
  parasol: (p) => rund(4, 0.78, (i) => i * H3 + 0.5 + p.v),
  cafetable: () => rund(3, 0.72, (i) => [0.4, 2.6, 4.6][i]),
  picnic: () => [1, -1].flatMap((s) => [-0.45, 0.45].map((x) => [x, s * 0.72, 0, -s, RITAD])),
  longtable: (p) => {
    const w2 = (p.w ?? 5) / 2, o2 = [];
    for (const s of [1, -1]) for (let x = 0.6 - w2; x < w2 - 0.3; x += 0.85) o2.push([x, s * 0.86, 0, -s, RITAD]);
    return o2;
  },
  waitbench: (p) => {
    const w2 = p.w ?? 3, n3 = Math.round(w2 / 0.62);
    return rad(n3, (i) => -w2 / 2 + (i + 0.5) * w2 / n3, 0, 0.47);
  },
  lockbench: (p) => {
    const w2 = p.w ?? 2.4;
    return rad(2, (i) => i ? w2 * 0.42 : 0, 0, 0.465);
  },
  sofa: (p) => {
    const w2 = p.w ?? 2.2, n3 = Math.max(1, Math.round((w2 - 0.4) / 0.75)), a = (w2 - 0.42) / n3;
    return rad(n3, (i) => -w2 / 2 + 0.21 + (i + 0.5) * a, 0.06, 0.48);
  },
  couch: () => rad(2, (i) => i ? 0.44 : -0.44, 0.06, 0.54),
  armchair: () => rad(1, () => 0, 0.05, 0.48),
  booth: () => rad(2, (i) => i ? 0.5 : -0.5, -0.24, 0.45),
  chair: () => rad(1, () => 0, 0, 0.5),
  stool: () => [[0, 0, 0, 0, 0.585]],
  desk: (p) => p.v > 0.3 ? [[0.1, 0.72, -0.2, -0.98, 0.5]] : [],
  station: () => [[0.05, 1.16, 0.296, -0.955, 0.5], [-0.17, -1.16, 0.479, 0.878, 0.5]],
  cellbord: () => [[0.62, 0, -1, 0, RITAD], [-0.62, 0, 1, 0, RITAD]]
};
var EGNA = { sofa: rad(2, (i) => i ? 0.387 : -0.387, 0.07, 0.49), chairw: rad(1, () => 0, 0.01, 0.48) };
var ut2 = (x, y, z, r, [lx, lz, dx, dz, h]) => {
  const c = Math.cos(r), n3 = Math.sin(r);
  return { x: x + lx * c + lz * n3, y: y + h - RITAD, z: z - lx * n3 + lz * c, yaw: dx || dz ? Math.atan2(-(dx * c + dz * n3), dx * n3 - dz * c) : null };
};
var sparat = /* @__PURE__ */ new WeakMap();
function sitsar(m) {
  let o2 = sparat.get(m);
  if (!o2) {
    o2 = m.props.flatMap((p) => (MOBLER[p.t]?.(p) ?? []).map((q) => ut2(p.x, p.y, p.z, p.r, q)));
    sparat.set(m, o2);
  }
  return o2;
}
var egnaSitsar = (k) => DEPLOY[k] ? EGNA[k]?.length ?? 0 : 0;
var egenSits = (d, i) => {
  const q = EGNA[d.k]?.[i];
  return q ? ut2(d.x, d.y, d.z, d.yaw, q) : null;
};
var egetId = (dep, i) => -(dep * 4 + i) - 1;
var urEgetId = (id) => [Math.floor((-id - 1) / 4), (-id - 1) % 4];

// src/shared/sim/drive.ts
var n2 = { x: 0, z: 0 };
var pt = { x: 0, z: 0 };
function carCircles(k) {
  const c = CARS[k];
  const r = c.hw, L = c.hl - r;
  return c.two ? [-L * 0.8, L * 0.8] : L > r * 1.7 ? [-L, 0, L] : [-L, 0, L];
}
function carShape(c) {
  const d = CARS[c.k];
  return boxShape(c.x, c.z, c.y + 0.18, c.y + d.h, d.hw, d.hl, c.yaw, F_MOVE | F_SHOT, "metal", c.id);
}
var carSpeed = (c) => c.vx * fwdX(c.yaw) + c.vz * fwdZ(c.yaw);
var nara = [];
var losa = [];
function losaNara(col, c, r) {
  losa.length = 0;
  if (!col.losa.size) return losa;
  for (const s of col.query(c.x - r, c.z - r, c.x + r, c.z + r, nara)) if (s.f & F_LOS) losa.push(s);
  return losa;
}
function nuddar(c, s, hw, hl) {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  if (s.k !== SK_CYL) return satOverlap(c.x, c.z, hw, hl, cs, sn, s);
  const dx = s.x - c.x, dz = s.z - c.z, qx = Math.max(Math.abs(dx * cs - dz * sn) - hw, 0), qz = Math.max(Math.abs(dx * sn + dz * cs) - hl, 0);
  return qx * qx + qz * qz < s.hx * s.hx;
}
function stepCar(c, mx, mz, b, col, dt, grip = 1) {
  const d = CARS[c.k];
  const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), rx = -fz, rz = fx;
  let vf = c.vx * fx + c.vz * fz, vs = c.vx * rx + c.vz * rz;
  const hand = (b & B_JUMP) !== 0;
  const dead = c.hp <= 0 || c.y < WATER_Y + 0.2;
  if (dead) mz = 0;
  c.thr = mz;
  const sp = Math.abs(vf);
  const dmg = c.flat ? 0.45 : 1;
  const top = d.top * dmg * (grip < 0.85 ? 0.82 : 1);
  if (c.gr) {
    if (mz > 0.05) vf += vf < -0.5 ? 18 * mz * dt : d.acc * mz * dt * Math.max(0, 1 - (sp / top) ** 2) * (0.75 + 0.25 * grip);
    else if (mz < -0.05) vf += vf > 0.6 ? 17 * mz * dt * Math.min(1, grip + 0.15) : d.acc * 0.75 * mz * dt * Math.max(0, 1 - sp / 9);
    if (hand) vf -= Math.sign(vf) * Math.min(sp, 9 * dt);
    vf -= vf * (0.035 + (Math.abs(mz) < 0.05 ? 0.28 : 0)) * dt;
    if (Math.abs(mz) < 0.05 && sp < 0.35) vf = damp(vf, 0, 8, dt);
    if (sp > top) vf = damp(vf, Math.sign(vf) * top, 1.6, dt);
    const maxS = 0.62 / (1 + sp * sp * 42e-4);
    c.steer = damp(c.steer, clamp(mx, -1, 1) * maxS, Math.abs(mx) > 0.05 ? 7 : 10, dt);
    const lat = d.grip * grip * dmg * (hand ? 0.55 : 1);
    let want = vf * Math.tan(c.steer) / d.wb;
    const lim = lat / Math.max(2, sp);
    want = clamp(want, -lim * 1.15, lim * 1.15) * (hand && sp > 5 ? 1.35 : 1);
    c.yr = damp(c.yr, -want, hand ? 5 : 9, dt);
    const slip = lat * (hand ? 0.5 : 1) * dt;
    vs -= clamp(vs, -slip, slip);
  } else c.yr = damp(c.yr, 0, 0.4, dt);
  c.yaw += c.yr * dt;
  c.vx = fx * vf + rx * vs;
  c.vz = fz * vf + rz * vs;
  if (c.gr) {
    const q = c.yr * dt * (hand ? 0.3 : 0.93), cq = Math.cos(q), sq = Math.sin(q), x = c.vx;
    c.vx = x * cq + c.vz * sq;
    c.vz = -x * sq + c.vz * cq;
  }
  let hit = null;
  const v = Math.hypot(c.vx, c.vz), steps = Math.max(1, Math.ceil(v * dt / 0.35)), sd = dt / steps;
  const cs = carCircles(c.k);
  const los = v > 0.03 ? losaNara(col, c, d.hl + 0.8 + v * dt) : null;
  for (let k = 0; k < steps; k++) {
    c.x += c.vx * sd;
    c.z += c.vz * sd;
    const ax2 = fwdX(c.yaw), az2 = fwdZ(c.yaw);
    if (los?.length) for (const s of los) {
      if (!col.shapes.has(s.id) || s.y1 < c.y + 0.06 || s.y0 > c.y + d.h * 0.85) continue;
      const i = s.own - OWN_LOS, q = col.losa.get(i);
      if (c.vx * c.vx + c.vz * c.vz < q.v * q.v || !nuddar(c, s, d.hw * 0.98, d.hl * 0.99)) continue;
      const f = losBroms(q.m, d.two);
      for (const e of q.s) col.remove(e);
      col.onLos?.(i, c, f);
      c.vx *= f;
      c.vz *= f;
    }
    for (const o2 of cs) {
      pt.x = c.x + ax2 * o2;
      pt.z = c.z + az2 * o2;
      const px = pt.x, pz = pt.z;
      if (!col.pushOut(pt, d.hw * 0.96, c.y + 0.42, c.y + d.h * 0.85, n2, c.id)) continue;
      const ddx = pt.x - px, ddz = pt.z - pz;
      c.x += ddx;
      c.z += ddz;
      const nl = Math.hypot(ddx, ddz);
      if (nl < 1e-5) continue;
      const nx = ddx / nl, nz = ddz / nl;
      const vn = c.vx * nx + c.vz * nz;
      if (vn < 0) {
        if (!hit || -vn > hit.v) hit = { v: -vn, x: pt.x - nx * d.hw, z: pt.z - nz * d.hw };
        c.vx -= nx * vn * 1.18;
        c.vz -= nz * vn * 1.18;
        const fr2 = 0.985;
        c.vx *= fr2;
        c.vz *= fr2;
        const arm2 = o2 * (ax2 * nz - az2 * nx);
        c.yr += clamp(-arm2 * -vn * 0.05, -1.6, 1.6);
      }
    }
  }
  c.x = clamp(c.x, -295, 295);
  c.z = clamp(c.z, -291, 289);
  const ax = fwdX(c.yaw), az = fwdZ(c.yaw), L = d.wb / 2, W = d.hw * 0.8;
  const h = (l, w2) => col.ground(c.x + ax * l - az * w2, c.z + az * l + ax * w2, 0.12, c.y + 0.75, c.id).y;
  const fl = h(L, -W), fr = h(L, W), bl = h(-L, -W), br = h(-L, W);
  const g = Math.max((fl + fr + bl + br) / 4, Math.max(fl, fr, bl, br) - 0.42);
  c.vy -= 17 * dt;
  const ny = c.y + c.vy * dt;
  if (ny <= g + 0.02) {
    if (c.vy < -8 && !hit) hit = { v: -c.vy * 0.5, x: c.x, z: c.z };
    c.y = g > c.y ? damp(c.y, g, 22, dt) : Math.max(g, ny);
    if (g - c.y > 0.3) c.y = g - 0.3;
    c.vy = c.gr ? Math.max(c.vy, Math.min(0, (g - c.y) / dt)) : 0;
    if (c.vy > 0) c.vy = 0;
    c.gr = true;
  } else {
    c.y = ny;
    c.gr = ny - g < 0.12;
  }
  if (c.y < WATER_Y - 0.6) {
    c.y = WATER_Y - 0.6;
    c.vy = 0;
    c.vx *= 0.9;
    c.vz *= 0.9;
    c.hp = Math.min(c.hp, 0);
  }
  const tp2 = Math.atan2((fl + fr - bl - br) / 2, d.wb), tr = Math.atan2((fr + br - fl - bl) / 2, W * 2);
  c.pitch = damp(c.pitch, c.gr ? tp2 : c.pitch, 10, dt);
  c.roll = damp(c.roll, c.gr ? tr : c.roll, 10, dt);
  return hit;
}
function seatPos(c, seat, o2 = { x: 0, y: 0, z: 0 }) {
  const s = CARS[c.k].seats[seat] ?? [0, 0.5, 0];
  const fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
  o2.x = c.x - fz * s[0] - fx * s[2];
  o2.z = c.z + fx * s[0] - fz * s[2];
  o2.y = c.y + s[1];
  return o2;
}

// src/shared/sim/klad.ts
var BYTE_T = 2.6;
var OSEDD = 3;
var LARM = 45;
function toggleMask(w2, a) {
  const I3 = a.inv, on = !I3[S_MASK];
  let j = -1;
  if (on) j = I3.findIndex((s, i) => s?.k === "mask" && i !== S_MASK);
  else {
    for (let i = BELT; i < MAIN && j < 0; i++) if (!I3[i]) j = i;
    for (let i = 0; i < BELT && j < 0; i++) if (!I3[i]) j = i;
  }
  if (j < 0) {
    w2.toast(a, on ? "Du har ingen r\xE5narluva. Tillverka en i ryggs\xE4cken." : "Ryggs\xE4cken \xE4r full", "bad");
    return;
  }
  moveSlot(I3, on ? j : S_MASK, I3, on ? S_MASK : j, 0, () => true, () => true);
  a.maskT = w2.t;
  w2.snd("cloth", a.mv.x, a.mv.y + 1.5, a.mv.z, 7);
}
function kladPlats(w2, a) {
  const p = a.mv;
  for (const q of w2.m.klad) if (q.t === a.team && dist2(q.x, q.z, p.x, p.z) < 3.4 + q.v && Math.abs(q.y - p.y) < 1.5) return q;
  for (const d of w2.deps.values()) if (d.team === a.team && DEPLOY[d.k].use === "klad" && dist2(d.x, d.z, p.x, p.z) < 3.4 && Math.abs(d.y - p.y) < 1.5) return { n: DEPLOY[d.k].n, pris: 0, x: d.x, y: d.y, z: d.z };
  return null;
}
function kladNej(w2, a, q) {
  if (!q.pris) return "";
  if (a.mask) return "Butiken sl\xE4pper inte in maskerade";
  if (w2.armed(a)) return "Stoppa undan vapnet f\xF6rst";
  for (const [id, l] of w2.alarms) if (l.t > w2.t) {
    const s = w2.m.shells.find((o2) => o2.id === id);
    if (s && dist2(s.x, s.z, q.x, q.z) < LARM) return "Butiken har l\xE5st medan larmet g\xE5r";
  }
  return count(a.inv, "dirty") < q.pris ? `Du beh\xF6ver ${kr(q.pris)}` : "";
}
function kladHint(w2, a, q) {
  const nej = kladNej(w2, a, q);
  if (nej) return { sub: nej, bad: true };
  return a.team === CRIME && a.wanted > 0 ? a.seenT > OSEDD ? { sub: "Ingen ser dig. Nya kl\xE4der skakar av polisen" } : { sub: "Polisen ser dig!", bad: true } : {};
}
var olika = (a, b) => [0, 1, 3, 4, 5, 6, 9].reduce((n3, i) => n3 + (a[i] !== b[i] ? 1 : 0), 0);
function kladStart(w2, a, v) {
  if (a.st !== OK || a.car || a.act || a.hands || a.sits || a.stun > 0) return;
  const q = kladPlats(w2, a);
  if (!q) return;
  const nej = kladNej(w2, a, q);
  if (nej) {
    w2.toast(a, nej, "bad");
    return;
  }
  const cop = a.team === COP, n3 = kladsel(kladOm(a.look, v, cop), cop);
  if (n3.join() === kladsel(a.look, cop).join()) {
    w2.toast(a, "De kl\xE4derna har du redan p\xE5 dig", "info");
    return;
  }
  a.nyk = n3;
  a.rel = 0;
  a.emote = 0;
  a.act = { k: "klad", id: 0, t: 0, dur: BYTE_T, x: a.mv.x, z: a.mv.z, label: "Byter om", arg: 1 };
  w2.snd("cloth", a.mv.x, a.mv.y + 1, a.mv.z, 7);
}
function vasten(w2, a, av) {
  const I3 = a.inv;
  if (av === !I3[S_VEST]) return;
  let j = -1;
  if (av) {
    for (let i = BELT; i < MAIN && j < 0; i++) if (!I3[i]) j = i;
  } else for (const k of ["vest1", "vest2"]) {
    const i = I3.findIndex((s, i2) => s?.k === k && i2 !== S_VEST);
    if (i >= 0) j = i;
  }
  if (j < 0) return;
  moveSlot(I3, av ? S_VEST : j, I3, av ? j : S_VEST, 0, () => true, () => true);
  w2.toast(a, av ? "V\xE4sten ligger i v\xE4skan. I civila kl\xE4der kan du handla i s\xE4ljluckor." : "Du tog p\xE5 dig v\xE4sten igen", "info");
}
function kladByt(w2, a) {
  const q = kladPlats(w2, a), n3 = a.nyk, cop = a.team === COP, g = kladsel(a.look, cop);
  a.nyk = null;
  if (!q || q.pris && !w2.pay(a, q.pris)) {
    a.act = null;
    return;
  }
  const uni = a.look.uni;
  a.look = kladOm(a.look, n3, cop);
  if (cop && uni === 4 !== (a.look.uni === 4)) vasten(w2, a, a.look.uni === 4);
  a.act.arg = q.pris ? 3 : 2;
  if (!cop && olika(g, n3) < 2) a.act.arg = 1;
  if (a.team === CRIME && a.inv[S_MASK]) toggleMask(w2, a);
  w2.mark("A", a.id);
  w2.snd(q.pris ? "cash" : "cloth", a.mv.x, a.mv.y + 1, a.mv.z, 8);
}
function kladKlar(w2, a, arg2) {
  if (a.wanted <= 0) return;
  if (arg2 < 2) {
    w2.toast(a, "Du ser n\xE4stan likadan ut. Polisen k\xE4nner fortfarande igen dig.", "bad");
    return;
  }
  if (a.seenT <= OSEDD) {
    w2.toast(a, "Polisen s\xE5g dig byta om. De letar fortfarande efter dig.", "bad");
    return;
  }
  a.wantT = 0;
  if (arg2 < 3) return;
  const x = a.mv.x, y = a.mv.y, z = a.mv.z, t = beskriv(a.look);
  w2.later.push({ t: w2.t + 3, f: () => w2.toast(a, "Expediten s\xE5g fundersam ut. Dr\xF6j inte kvar.", "info") }, { t: w2.t + 25, f: () => {
    w2.team(COP, `Tips fr\xE5n kl\xE4dbutiken: en kund hade br\xE5ttom. ${t}.`, "cop", "Sambandscentralen");
    w2.emit({ e: "ping", tm: COP, x, y, z, k: "tip", r: 25 });
  } });
}

// src/shared/sim/traffic.ts
function lane(w2, a, b, t, off = 2.3) {
  const p = w2.m.nav[a], q = w2.m.nav[b], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
  const k = Math.min(1, t / l);
  return [p.x + dx * k - dz / l * off, p.z + dz * k + dx / l * off];
}
var inCity = (w2, n3) => {
  const q = w2.m.nav[n3];
  return Math.abs(q.x) < 128 && q.z > 10 && q.z < 200;
};
function spawnTraffic(w2, near4 = false) {
  const nodes = w2.m.nav.filter((n3) => inCity(w2, n3.id) && n3.links.length > 1);
  for (let q = 0; q < 12; q++) {
    const n3 = w2.rng.pick(nodes), l = w2.rng.pick(n3.links);
    if (!inCity(w2, l)) continue;
    const [x, z] = lane(w2, n3.id, l, 6);
    if (!near4 && w2.players().some((p) => dist2(p.mv.x, p.mv.z, x, z) < 70)) continue;
    if ([...w2.cars.values()].some((c2) => dist2(c2.x, c2.z, x, z) < 9)) continue;
    const o2 = w2.m.nav[l];
    const k = w2.rng.pick(["sedan", "hatch", "wagon", "taxi", "van", "hatch", "pickup"]), c = w2.addCar(k, x, z, Math.atan2(-(o2.x - n3.x), -(o2.z - n3.z)), carCol(k, w2.rng));
    c.ev = true;
    c.engine = true;
    c.t = w2.t;
    w2.auto.push({ car: c.id, path: [n3.id, l], i: 1, spd: 9 + w2.rng.next() * 3, k: "civ", wait: 0, stuck: 0, honk: 0 });
    return;
  }
}
function spawnVan(w2) {
  const a = nearestNode(w2.m, w2.rng.chance(0.5) ? -125 : 125, 14), mid = nearestNode(w2.m, 32, 106), e = nearestNode(w2.m, w2.rng.chance(0.5) ? -62 : 62, 194);
  const p = roadPath(w2.m, a, mid), q = roadPath(w2.m, mid, e);
  if (p.length < 2) return;
  const path = [...p, ...q.slice(1)];
  const [x, z] = lane(w2, path[0], path[1], 3);
  const o2 = w2.m.nav[path[1]];
  const c = w2.addCar("armored", x, z, Math.atan2(-(o2.x - x), -(o2.z - z)), 0, true);
  c.ev = true;
  c.engine = true;
  c.t = w2.t;
  w2.auto.push({ car: c.id, path, i: 1, spd: 8.5, k: "van", wait: 0, stuck: 0, honk: 0 });
  w2.van = { car: c.id, t: 0, st: 1 };
  w2.mark("w", 0);
}
function stepTraffic(w2) {
  for (let q = w2.auto.length - 1; q >= 0; q--) {
    const A = w2.auto[q], c = w2.cars.get(A.car);
    if (!c || c.hp <= 0 || c.seats[0]) {
      w2.auto.splice(q, 1);
      if (c) {
        c.ev = A.k === "van";
        c.t = w2.t;
      }
      continue;
    }
    if (A.k === "van" && w2.van.st !== 1) {
      w2.auto.splice(q, 1);
      continue;
    }
    const stop = c.flat || A.k === "van" && c.hp < CARS.armored.hp * 0.45;
    if (stop || w2.t - c.hit < 0.2 && c.hp < CARS[c.k].hp * 0.75 && A.k === "civ") {
      if (A.k === "civ") {
        abandon(w2, c);
        w2.auto.splice(q, 1);
        continue;
      }
      c.engine = false;
      stepCar(c, 0, 0, 1, w2.col, TICK);
      if (Math.hypot(c.vx, c.vz) < 1) {
        w2.emit({ e: "_vanstop", id: c.id });
        w2.auto.splice(q, 1);
      }
      continue;
    }
    const a = A.path[A.i - 1], b = A.path[A.i];
    const p = w2.m.nav[a], n3 = w2.m.nav[b];
    const dx = n3.x - p.x, dz = n3.z - p.z, l = Math.hypot(dx, dz) || 1;
    const s = ((c.x - p.x) * dx + (c.z - p.z) * dz) / l;
    const look = 6 + Math.hypot(c.vx, c.vz) * 0.45;
    let tx, tz, want = A.spd;
    const nx = A.path[A.i + 1];
    if (s + look > l && nx !== void 0) {
      [tx, tz] = lane(w2, b, nx, Math.max(0, s + look - l));
      const o2 = w2.m.nav[nx];
      const turn = Math.abs(wrapAngle(Math.atan2(-(o2.x - n3.x), -(o2.z - n3.z)) - Math.atan2(-dx, -dz)));
      if (turn > 0.5) want = 4.6;
    } else [tx, tz] = lane(w2, a, b, s + look);
    if (nx !== void 0 && l - s < 16 && want > 7) {
      const o2 = w2.m.nav[nx];
      const turn = Math.abs(wrapAngle(Math.atan2(-(o2.x - n3.x), -(o2.z - n3.z)) - Math.atan2(-dx, -dz)));
      if (turn > 0.5) want = 6;
    }
    const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), hl = CARS[c.k].hl;
    let block = false;
    const chk = (x, z, r) => {
      const ex = x - c.x, ez = z - c.z, f = ex * fx + ez * fz, sd = Math.abs(ex * -fz + ez * fx);
      if (f > 0 && f < hl + 3 + Math.hypot(c.vx, c.vz) * 0.75 + r && sd < 1.25 + r * 0.5) block = true;
    };
    for (const o2 of w2.actors.values()) if (!o2.gone && !o2.car && Math.abs(o2.mv.x - c.x) < 16 && Math.abs(o2.mv.z - c.z) < 16) chk(o2.mv.x, o2.mv.z, 0.4);
    for (const o2 of w2.cars.values()) if (o2 !== c && Math.abs(o2.x - c.x) < 18 && Math.abs(o2.z - c.z) < 18) {
      const same2 = Math.cos(o2.yaw - c.yaw) > -0.4;
      if (same2 || Math.hypot(o2.vx, o2.vz) < 0.6) chk(o2.x, o2.z, 1.6);
      if (o2.siren && dist2(o2.x, o2.z, c.x, c.z) < 26) want = Math.min(want, 2.5);
    }
    if (block) {
      want = 0;
      A.wait += TICK;
      if (A.wait > 3 && w2.t > A.honk) {
        A.honk = w2.t + 5;
        w2.snd("horn", c.x, c.y + 1, c.z, 60, 0.6);
      }
      if (A.wait > 9) {
        want = A.spd * 0.5;
        if (A.wait > 14) A.wait = 0;
      }
    } else A.wait = 0;
    const st = want > 0 ? steerCar(c, tx, tz, want) : { mx: 0, mz: -1, b: 1 };
    const vf = c.vx * fx + c.vz * fz;
    if (want === 0 && vf < 0.4) {
      c.vx = c.vz = 0;
      c.yr = 0;
    } else {
      const h = stepCar(c, st.mx, st.mz, want === 0 && vf > 0 ? 0 : st.b, w2.col, TICK);
      if (h && h.v > 3) w2.crash(c, h.v * 0.5, h.x, h.z, null);
    }
    c.t = w2.t;
    if (want > 1 && Math.abs(vf) < 0.4) {
      A.stuck += TICK;
      if (A.stuck > 5) {
        if (A.k === "van") {
          const o2 = w2.m.nav[b];
          c.x = o2.x;
          c.z = o2.z;
          A.stuck = 0;
        } else if (!w2.actorNear(c.x, c.z, 40)) {
          w2.removeCar(c);
          w2.auto.splice(q, 1);
          continue;
        } else if (A.stuck > 9) {
          abandon(w2, c);
          w2.auto.splice(q, 1);
          continue;
        }
      }
    } else A.stuck = Math.max(0, A.stuck - TICK);
    if (s > l - 2.5) {
      A.i++;
      if (A.k === "civ") {
        const pr = a, opts = w2.m.nav[b].links.filter((k) => k !== pr && inCity(w2, k));
        A.path = [a, b, opts.length ? w2.rng.pick(opts) : pr];
        A.i = 2;
      } else if (A.i >= A.path.length) {
        w2.emit({ e: "_vandone", id: c.id });
        w2.auto.splice(q, 1);
      }
    }
  }
  if (w2.tick % 60 === 31) {
    const n3 = w2.auto.filter((a) => a.k === "civ").length;
    if (n3 < 6) spawnTraffic(w2);
    for (const A of [...w2.auto]) {
      if (A.k !== "civ") continue;
      const c = w2.cars.get(A.car);
      if (c && !w2.actorNear(c.x, c.z, 170) && w2.rng.chance(0.05)) {
        w2.removeCar(c);
        w2.auto.splice(w2.auto.indexOf(A), 1);
      }
    }
    for (const c of [...w2.cars.values()]) if (c.ev && c.k !== "armored" && !w2.auto.some((a) => a.car === c.id) && !c.seats.some((s) => s) && w2.t - c.t > 150 && !w2.actorNear(c.x, c.z, 60)) w2.removeCar(c);
  }
}
function abandon(w2, c) {
  c.engine = false;
  c.t = w2.t;
  w2.mark("V", c.id);
  w2.emit({ e: "_driverout", id: c.id });
}

// src/shared/sim/econ.ts
function unitPrice(w2, vi, k) {
  const v = w2.m.villages[vi], s = w2.villages[vi];
  const b = DEMAND[v.key]?.[k];
  if (!b) return k === "evid" ? 600 : 0;
  return (ITEMS[k]?.v ?? 0) * b * (s.dem[k] ?? 1) * (1 + Math.min(10, s.rep) * 0.015);
}
function usbPrice(w2, vi, coins) {
  const v = w2.m.villages[vi];
  return coins * w2.rate * (DEMAND[v.key]?.usb ?? 0) * (1 + Math.min(10, w2.villages[vi].rep) * 0.01);
}
function sellGoods(w2, a, k, n3) {
  if (a.team !== CRIME) return;
  const vi = w2.m.villages.findIndex((v2) => dist2(v2.buyer.x, v2.buyer.z, a.mv.x, a.mv.z) < 7);
  if (vi < 0) return;
  const s = w2.villages[vi], v = w2.m.villages[vi];
  let sum = 0, sold = 0;
  if (k === "usb") {
    for (let i = 0; i < a.inv.length; i++) {
      const q = a.inv[i];
      if (q?.k === "usb" && q.d) {
        sum += usbPrice(w2, vi, q.d);
        a.inv[i] = null;
        sold++;
      }
    }
  } else {
    n3 = Math.min(Math.floor(n3), count(a.inv, k));
    if (n3 <= 0) return;
    const o2 = s.order;
    const bonus = o2 && o2.k === k && n3 >= o2.n;
    for (let i = 0; i < n3; i++) {
      const p = unitPrice(w2, vi, k) * (bonus && i < o2.n ? 1 + o2.bonus : 1);
      if (p <= 0) break;
      sum += p;
      sold++;
      s.dem[k] = Math.max(0.35, (s.dem[k] ?? 1) - (ITEMS[k]?.v ?? 500) / 26e3);
    }
    take(a.inv, k, sold);
    if (bonus) {
      w2.toast(a, `Best\xE4llningen levererad! +${Math.round(o2.bonus * 100)} %`, "good");
      s.order = null;
      s.orderT = w2.t + 160 + w2.rng.next() * 160;
      s.rep += 1;
    }
  }
  if (sum <= 0) return;
  sum = Math.round(sum);
  w2.giveOrDrop(a, "dirty", sum);
  a.stats.earn += sum;
  w2.sellRest += sum;
  if (w2.sellRest >= 3e3) {
    const p = Math.floor(w2.sellRest / 3e3);
    w2.sellRest -= p * 3e3;
    w2.score(CRIME, p, `Aff\xE4rer i ${v.name}`);
  }
  s.sold += sum;
  s.rep = Math.min(10, s.rep + sum / 5e3);
  w2.snd("cash", a.mv.x, a.mv.y + 1, a.mv.z, 14);
  w2.toast(a, `S\xE5lde ${sold} \xD7 ${(ITEMS[k]?.n ?? k).toLowerCase()} f\xF6r ${kr(sum)}`, "money");
  w2.mark("w", 0);
  if (w2.rng.chance(0.6 - s.rep * 0.05)) {
    const at = w2.t + 6 + w2.rng.next() * 12;
    w2.later.push({ t: at, f: () => {
      w2.team(COP, `Tips: n\xE5gon s\xE4ljer ${k === "usb" ? "krypto" : "varor"} i ${v.name}`, "cop", "Sambandscentralen");
      w2.emit({ e: "ping", tm: COP, x: v.x, y: v.y, z: v.z, k: "tip", r: v.r });
      for (const b of w2.bases) if (b.hot > 0) addEv(w2, b, 2.5, "tips");
    } });
  }
}
function buyCoins(w2, a, how, n3) {
  if (a.team !== CRIME) return;
  const pc = [...w2.deps.values()].find((d) => d.k === "pc" && d.team === a.team && d.p > 0.4 && Math.hypot(d.x - a.mv.x, d.z - a.mv.z) < 4);
  if (!pc) return;
  n3 = clamp(n3, 0, w2.coins);
  if (n3 < 0.01) return;
  if (how === "usb") {
    const i = a.inv.findIndex((q2) => q2?.k === "usb" && !q2.d);
    if (i < 0) {
      w2.toast(a, "Du beh\xF6ver en tom h\xE5rdvarupl\xE5nbok", "bad");
      return;
    }
    const q = a.inv[i];
    w2.coins -= n3;
    const d = Math.round(n3 * 1e3) / 1e3;
    if (q.n > 1) {
      q.n--;
      if (give(a, "usb", 1, d)) {
        q.n++;
        w2.coins += n3;
        w2.toast(a, "Fullt", "bad");
        return;
      }
    } else q.d = d;
    w2.toast(a, `${n3.toFixed(2)} NORR p\xE5 pl\xE5nboken`, "good");
    w2.snd("ding", a.mv.x, a.mv.y + 1, a.mv.z, 6);
    return;
  }
  const v = Math.round(n3 * w2.rate * 0.82);
  w2.coins -= n3;
  w2.rate = Math.max(480, w2.rate * (1 - Math.min(0.12, v / 26e4)));
  w2.giveOrDrop(a, "dirty", v);
  a.stats.earn += v;
  w2.snd("cash", a.mv.x, a.mv.y + 1, a.mv.z, 10);
  w2.toast(a, `S\xE5lde ${n3.toFixed(2)} NORR f\xF6r ${kr(v)}`, "money");
  const b = w2.bases.find((q) => dist2(q.x, q.z, pc.x, pc.z) < q.r + 8);
  if (b) {
    addEv(w2, b, Math.min(14, 1 + v / 2200), "krypto");
  }
}
var GRABS = { register: 1, safe: 1, display: 1, vault: 5, goldrack: 2, crates: 3, evidence: 4 };
function heistUse(w2, a, i) {
  if (a.team !== CRIME) return null;
  const h = w2.m.heists[i], s = w2.heists[i], sh = w2.m.shells.find((q) => q.id === h.shell);
  if (s.cool > w2.t) return { k: "info", label: h.k === "display" ? "Krossad" : "Tomt", dur: 0 };
  const left = GRABS[h.k] - s.amt;
  const sub = GRABS[h.k] > 1 ? `${left} kvar` : void 0;
  switch (h.k) {
    case "register":
      return { k: "hgrab", label: "T\xF6m kassan", dur: 4.5, bad: true };
    case "display":
      return { k: "hgrab", label: "Krossa montern", dur: 1.3, bad: true };
    case "safe":
      return count(a.inv, "drill") ? { k: "hdrill", label: "Borra kassask\xE5pet", dur: 7, bad: true } : count(a.inv, "pickset") ? { k: "hpick", label: "Dyrka kassask\xE5pet", dur: 13, bad: true } : { k: "info", label: "Kassask\xE5p: kr\xE4ver dyrkset eller borr", dur: 0, bad: true };
    case "vault": {
      const d = w2.m.doors.findIndex((q) => q.shell === h.shell && q.lock === "vault");
      if (d >= 0 && !w2.doors[d].open) return null;
      return { k: "hgrab", label: "Fyll v\xE4skan", dur: 3.6, bad: true, sub };
    }
    case "goldrack": {
      const d = w2.m.doors.findIndex((q) => q.shell === h.shell && q.lock === "vault");
      if (d >= 0 && !w2.doors[d].open) return null;
      return { k: "hgrab", label: "Ta guldtackor", dur: 3, bad: true, sub };
    }
    case "crates":
      return { k: "hgrab", label: "Bryt upp l\xE5dan", dur: 4, bad: true, sub };
    case "evidence":
      return w2.evStock > 0 ? { k: "hgrab", label: "Stj\xE4l beslag", dur: 4, bad: true, sub: `${w2.evStock} p i hyllorna` } : { k: "info", label: "Inget beslag h\xE4r \xE4n", dur: 0 };
  }
  void sh;
  return null;
}
var ROB_P = { narlivs: 3, mack: 3, lager: 5, guld: 6, klubb: 6, bank: 10 };
function heistDone(w2, a, i, how) {
  const h = w2.m.heists[i], s = w2.heists[i], sh = w2.m.shells.find((q) => q.id === h.shell), r = w2.rng;
  if (s.cool > w2.t) return;
  const big = sh.kind === "bank" ? 2 : sh.kind === "mack" || sh.kind === "klubb" ? 1.35 : 1;
  let n3 = 0;
  if (how === "hpick" && r.chance(0.35)) take(a.inv, "pickset", 1);
  switch (h.k) {
    case "register":
      n3 = Math.round(r.int(1400, 2600) * big);
      w2.giveOrDrop(a, "dirty", n3);
      w2.snd("register", h.x, h.y + 1, h.z, 25);
      break;
    case "safe":
      n3 = Math.round((sh.kind === "lager" ? 7e3 : sh.kind === "klubb" ? 11e3 : sh.kind === "guld" ? 9e3 : sh.kind === "bank" ? 9e3 : 4200) * r.range(0.8, 1.25));
      w2.giveOrDrop(a, "dirty", n3);
      w2.snd("safeopen", h.x, h.y + 0.6, h.z, 20);
      if (r.chance(0.4)) w2.giveOrDrop(a, "a357", 6);
      break;
    case "display": {
      const q = r.int(2, 4);
      w2.giveOrDrop(a, "jewel", q);
      n3 = q * 1500;
      w2.snd("glass", h.x, h.y + 1, h.z, 70);
      w2.fx("glass", h.x, h.y + 1.05, h.z, 50, { hw: 0.9, hh: 0.2, yaw: h.key.length });
      break;
    }
    case "vault":
      n3 = r.int(6200, 8200);
      w2.giveOrDrop(a, "dirty", n3);
      w2.snd("cash", h.x, h.y + 1, h.z, 16);
      break;
    case "goldrack":
      w2.giveOrDrop(a, "gold", 1);
      n3 = 9e3;
      w2.snd("clink", h.x, h.y + 1, h.z, 16);
      break;
    case "crates": {
      const q = r.int(2, 3);
      w2.giveOrDrop(a, "stolen", q);
      n3 = q * 1200;
      w2.snd("crate", h.x, h.y + 1, h.z, 24);
      break;
    }
    case "evidence": {
      const q = Math.min(6, w2.evStock);
      w2.evStock -= q;
      w2.giveOrDrop(a, "evid", q);
      w2.score(COP, -q, "Beslag stulet");
      n3 = q * 600;
      break;
    }
  }
  if (h.k !== "evidence" && (w2.robbed.get(sh.id) ?? -1) < w2.t) {
    w2.robbed.set(sh.id, w2.t + 300);
    w2.score(CRIME, ROB_P[sh.kind] ?? 3, `R\xE5n: ${nice(sh.name)}`);
  }
  a.stats.heist += n3;
  a.stats.earn += n3;
  s.amt++;
  s.by = a.id;
  if (s.amt >= GRABS[h.k]) {
    s.amt = 0;
    s.st = 1;
    s.cool = w2.t + (sh.kind === "bank" ? 760 : sh.kind === "guld" ? 560 : h.k === "evidence" ? 60 : 380) + r.next() * 60;
    if (h.k === "vault") w2.score(CRIME, 5, "Bankvalvet t\xF6mt");
  }
  w2.mark("h", i);
  startAlarm(w2, h.shell, a, "r\xE5n");
  w2.crime(a, sh.kind === "bank" || sh.kind === "polis" ? 4 : sh.kind === "narlivs" ? 2 : 3, "r\xE5n");
}
function startAlarm(w2, shell, a, what) {
  const sh = w2.m.shells.find((q) => q.id === shell);
  if (!sh || sh.kind === "handel" || sh.kind === "gomstalle" || sh.kind === "skrot") return;
  const o2 = w2.alarms.get(shell);
  if (o2 && o2.t > w2.t) {
    o2.t = Math.max(o2.t, w2.t + 40);
    return;
  }
  const j = w2.jam.find((q) => dist2(q.x, q.z, sh.x, sh.z) < 45), tyst = klippt(w2, shell);
  const delay = Math.max(j ? j.t - w2.t : 0, tyst ? TYST_T : j ? 0 : sh.kind === "narlivs" || sh.kind === "mack" ? 9 : sh.kind === "bank" ? 4 : 6);
  w2.alarms.set(shell, { shell, t: w2.t + 90 + delay, jam: w2.t + delay, told: false, tyst });
  void a;
  void what;
}
function spawnTruckLoot(w2, x, y, z) {
  for (let i = 0; i < 3; i++) w2.dropBag([mk("dirty", w2.rng.int(13500, 17500)), i === 0 ? mk("gold", 1) : null], x + (w2.rng.next() - 0.5) * 2.6, y, z + (w2.rng.next() - 0.5) * 2.6 + i * 1.2, CIV);
}
function callExtract(w2, a, i) {
  const e = w2.ext[i], q = w2.m.extracts[i];
  if (e.st !== "idle") return;
  if (w2.ext.some((o2) => o2.st === "called" || o2.st === "here")) {
    w2.toast(a, "En annan transport \xE4r redan p\xE5 v\xE4g", "bad");
    return;
  }
  e.st = "called";
  e.t = 45;
  e.by = a.id;
  e.sum = 0;
  w2.mark("x", i);
  w2.team(CRIME, `${q.name} \xE4r p\xE5 v\xE4g. 45 sekunder kvar.`, "crime", "Kontakten");
  w2.later.push({ t: w2.t + 25, f: () => {
    w2.team(COP, `Radiotrafik tyder p\xE5 en \xF6verl\xE4mning vid ${q.kind === "boat" ? "kajen" : q.kind === "train" ? "j\xE4rnv\xE4gen i norr" : "f\xE4ltet i \xF6ster"}`, "cop", "Sambandscentralen");
    w2.emit({ e: "ping", tm: COP, x: q.x, y: q.y, z: q.z, k: "tip", r: 70 });
  } });
}
var EXPORT = { pack: 0.8, weed: 0.7, moon: 0.75, jewel: 0.85, gold: 0.95, stolen: 0.8, evid: 0, gpu: 0.3 };
var CHANGE = 1e3;
function depositExtract(w2, a, i) {
  const e = w2.ext[i], q = w2.m.extracts[i];
  if (e.st !== "here" || a.team !== CRIME) return;
  let sum = 0, change = CHANGE;
  const all = [a.inv];
  for (const c of w2.cars.values()) if (c.cont && !CARS_COP.has(c.k) && dist2(c.x, c.z, q.x, q.z) < q.r + 9) {
    const t = w2.conts.get(c.cont);
    if (t) all.push(t.s);
  }
  for (const s of all) for (let j = 0; j < s.length; j++) {
    const o2 = s[j];
    if (!o2) continue;
    if (o2.k === "dirty") {
      const keep = s === a.inv ? Math.min(change, o2.n) : 0;
      change -= keep;
      sum += o2.n - keep;
      if (keep) o2.n = keep;
      else s[j] = null;
    } else if (o2.k === "usb" && o2.d) {
      sum += o2.d * w2.rate * 0.85;
      s[j] = null;
    } else if (o2.k === "evid") {
      sum += o2.n * 700;
      s[j] = null;
    } else if (EXPORT[o2.k]) {
      sum += o2.n * (ITEMS[o2.k].v ?? 0) * EXPORT[o2.k];
      s[j] = null;
    }
  }
  sum = Math.round(sum);
  if (sum <= 0) {
    w2.toast(a, "Du har inget att lasta", "bad");
    return;
  }
  e.sum += sum;
  w2.match.washed += sum;
  w2.washRest += sum;
  const p = Math.floor(w2.washRest / 1e3);
  w2.washRest -= p * 1e3;
  w2.score(CRIME, p, `Tv\xE4ttade ${kr(sum)}`);
  w2.snd("cash", a.mv.x, a.mv.y + 1, a.mv.z, 30);
  w2.snd("ding", a.mv.x, a.mv.y + 1, a.mv.z, 30);
  w2.team(CRIME, `${kr(sum)} \xE4r tv\xE4ttade och s\xE4kra`, "money");
  w2.mark("x", i);
}
var CARS_COP = /* @__PURE__ */ new Set(["police", "policevan", "armored"]);
function stepEcon(w2, dt) {
  if (w2.later.length) {
    const l = w2.later.filter((q) => q.t <= w2.t);
    if (l.length) {
      w2.later = w2.later.filter((q) => q.t > w2.t);
      for (const q of l) q.f();
    }
  }
  if (w2.tick % 30 !== 13) return;
  dt = 1;
  w2.villages.forEach((s, i) => {
    const v = w2.m.villages[i];
    for (const k in s.dem) s.dem[k] = Math.min(1, s.dem[k] + dt / 300);
    if (s.order) {
      s.order.t -= dt;
      if (s.order.t <= 0) {
        s.order = null;
        s.orderT = w2.t + 120 + w2.rng.next() * 150;
        w2.mark("w", 0);
      }
    } else if (w2.t > s.orderT) {
      const ks = Object.keys(DEMAND[v.key]).filter((k2) => ["pack", "weed", "moon", "jewel", "stolen"].includes(k2));
      const k = w2.rng.pick(ks);
      const n3 = k === "moon" ? w2.rng.int(4, 10) : k === "jewel" || k === "stolen" ? w2.rng.int(2, 5) : w2.rng.int(12, 40);
      s.order = { k, n: n3, bonus: w2.rng.int(3, 6) / 10, t: 300 };
      s.orderT = 1e9;
      w2.team(CRIME, `${v.name} vill ha ${n3} \xD7 ${ITEMS[k].n.toLowerCase()}. Betalar ${Math.round(s.order.bonus * 100)} % extra.`, "money", v.name);
      w2.mark("w", 0);
    }
    if (s.rep >= 1.5 && w2.t > s.warn) {
      for (const c of w2.players(COP)) if (dist2(c.mv.x, c.mv.z, v.x, v.z) < v.r + 45 && w2.players(CRIME).some((a) => dist2(a.mv.x, a.mv.z, v.x, v.z) < v.r + 70)) {
        s.warn = w2.t + 60;
        w2.team(CRIME, `Polis p\xE5 v\xE4g mot ${v.name}!`, "bad", "Spejaren");
        w2.emit({ e: "ping", tm: CRIME, x: c.mv.x, y: c.mv.y, z: c.mv.z, k: "enemy" });
        break;
      }
    }
  });
  w2.ext.forEach((e, i) => {
    if (e.st === "idle") return;
    e.t -= dt;
    const q = w2.m.extracts[i];
    if (e.st === "called" && e.t <= 0) {
      e.st = "here";
      e.t = 55;
      w2.trans.set(i, true);
      w2.snd("horn_" + q.kind, q.x, q.y + 2, q.z, 260);
      w2.team(CRIME, `${q.name} \xE4r h\xE4r! Lasta inom ${e.t} sekunder.`, "good", "Kontakten");
      w2.team(COP, `${q.name} har synts p\xE5 plats!`, "cop", "Sambandscentralen");
      w2.emit({ e: "ping", tm: COP, x: q.x, y: q.y, z: q.z, k: "tip", r: 20 });
      w2.mark("x", i);
    } else if (e.st === "here" && e.t <= 0) {
      e.st = "cool";
      e.t = 75;
      w2.trans.set(i, false);
      w2.snd("horn_" + q.kind, q.x, q.y + 2, q.z, 260);
      w2.mark("x", i);
    } else if (e.st === "cool" && e.t <= 0) {
      e.st = "idle";
      w2.mark("x", i);
    } else if (Math.floor(e.t) % 5 === 0) w2.mark("x", i);
  });
  stepLarm(w2);
  for (const [id, al] of w2.alarms) {
    const sh = w2.m.shells.find((s) => s.id === id);
    if (!al.told && w2.t >= al.jam) {
      al.told = true;
      w2.mark("a", id);
      w2.team(COP, al.tyst ? `Vittnen ringer: r\xE5n, ${nice(sh.name)}` : `Larm: ${nice(sh.name)}`, "bad", al.tyst ? "Sambandscentralen" : "Larmcentralen");
      w2.emit({ e: "ping", tm: COP, x: sh.x, y: sh.y, z: sh.z, k: "alarm" });
      if (!al.tyst) w2.snd("alarmstart", sh.x, sh.y + 3, sh.z, 120);
    }
    if (w2.t > al.t) {
      w2.alarms.delete(id);
      w2.mark("a", id);
    }
  }
  w2.heists.forEach((h, i) => {
    if (h.st && w2.t > h.cool) {
      h.st = 0;
      h.amt = 0;
      w2.mark("h", i);
      const q = w2.m.heists[i];
      if (q.k === "vault") w2.doors.forEach((d, j) => {
        if (w2.m.doors[j].shell === q.shell && w2.m.doors[j].lock === "vault") {
          d.lock = true;
          d.hp = 2e3;
          w2.setDoor(j, false);
        }
      });
    }
  });
  w2.doors.forEach((d, j) => {
    const q = w2.m.doors[j];
    if (!d.open && !d.lock && ["locked", "police", "cell"].includes(q.lock) && w2.tick % 1800 < 30 && !w2.actorNear(q.x, q.z, 12)) d.lock = true;
  });
  w2.van.t -= dt;
  if (w2.van.st === 0 && w2.van.t <= 0) {
    spawnVan(w2);
    if (w2.van.st === 1) {
      w2.team(CRIME, "En v\xE4rdetransport har k\xF6rt in i stan. 50 000 kr ombord.", "money", "Kontakten");
      w2.team(COP, "V\xE4rdetransport i stan. Eskortera den till hamnen.", "cop", "Sambandscentralen");
    }
  } else if (w2.van.st > 0 && !w2.cars.has(w2.van.car)) {
    w2.van = { car: 0, t: 460, st: 0 };
    w2.mark("w", 0);
  } else if (w2.van.st === 2 && w2.van.t <= 0) {
    const c = w2.cars.get(w2.van.car);
    if (c) w2.removeCar(c);
  }
  for (const [id, t] of w2.atms) if (w2.t > t) {
    w2.atms.delete(id);
    w2.mark("m", id);
  }
  for (const b of w2.players(CRIME)) if (b.car && w2.night) {
    const c = w2.cars.get(b.car);
    if (c && !c.lights && b.seat === 0) {
      c.lights = true;
      w2.mark("V", c.id);
    }
  }
  void fwdX;
  void fwdZ;
}

// src/shared/sim/dronare.ts
var DRON_R = 0.28;
var DRON_RACK = 170;
var DRON_TID = 150;
var DRON_HP = 22;
var DRON_V = 9;
var DRON_VMAX = 14;
var DRON_VY = 5.2;
var DRON_TAK = 45;
var DRON_SYN = 45;
var DRON_LAMP = 32;
var DRON_VARM = 60;
var DRON_KYLD = 22;
var KON = 0.8;
var STOR_R = 40;
var LIGGER = 240;
var N = { x: 0, z: 0 };
var D2 = { x: 0, y: 0, z: 0 };
function stepDron(d, mx, mz, upp3, yaw, pitch, fart, col, dt = TICK) {
  const l = Math.sqrt(mx * mx + mz * mz);
  if (l > 1) {
    mx /= l;
    mz /= l;
  }
  const fx = fwdX(yaw), fz = fwdZ(yaw);
  d.yaw = yaw;
  d.pitch = pitch;
  d.vx = damp(d.vx, (fx * mz - fz * mx) * fart, 2.6, dt);
  d.vz = damp(d.vz, (fz * mz + fx * mx) * fart, 2.6, dt);
  d.vy = damp(d.vy, clamp(upp3, -1, 1) * DRON_VY, 3.4, dt);
  const v = Math.sqrt(d.vx * d.vx + d.vy * d.vy + d.vz * d.vz), n3 = Math.max(1, Math.ceil(v * dt / 0.2)), s = dt / n3;
  let hit = 0;
  for (let k = 0; k < n3; k++) {
    d.x += d.vx * s;
    d.z += d.vz * s;
    if (col.pushOut(d, DRON_R, d.y + 0.02, d.y + 0.14, N)) {
      const q = Math.sqrt(N.x * N.x + N.z * N.z);
      if (q > 0.01) {
        const nx = N.x / q, nz = N.z / q, m = d.vx * nx + d.vz * nz;
        if (m < 0) {
          hit = Math.max(hit, -m);
          d.vx -= nx * m * 1.25;
          d.vz -= nz * m * 1.25;
        }
      }
    }
    d.y += d.vy * s;
    const g = Math.max(col.ground(d.x, d.z, DRON_R * 0.8, d.y + 0.12).y, WATER_Y + 0.35) + 0.2;
    if (d.y < g) {
      if (d.vy < 0) {
        hit = Math.max(hit, -d.vy * 0.7);
        d.vy = 0;
      }
      d.y = g;
    } else if (d.vy > 0) {
      const c = col.ceiling(d.x, d.z, DRON_R * 0.8, d.y - 0.02) - 0.18;
      if (d.y > c) {
        hit = Math.max(hit, d.vy * 0.7);
        d.y = c;
        d.vy = 0;
      }
    }
  }
  d.x = clamp(d.x, -292, 292);
  d.z = clamp(d.z, -288, 286);
  const top = Math.max(WATER_Y, col.height(d.x, d.z)) + DRON_TAK;
  if (d.y > top) d.vy = Math.min(d.vy, (top - d.y) * 2.5);
  return hit;
}
function styrDron(d, i, col) {
  if (!(i.b & B_DRON)) return stepDron(d, 0, 0, 0, d.yaw, d.pitch, 0, col);
  return stepDron(d, clamp(i.mx, -1, 1), clamp(i.mz, -1, 1), (i.b & B_JUMP ? 1 : 0) - (i.b & B_CROUCH ? 1 : 0), wrapAngle(+i.yaw || 0), clamp(+i.pitch || 0, -1.5, 0.7), i.b & B_SPRINT ? DRON_VMAX : DRON_V, col);
}
var STILL = { s: 0, mx: 0, mz: 0, yaw: 0, pitch: 0, ay: 0, ap: 0, b: 0, rt: 0 };
var FRUSEN = { ...MOD0, frozen: true };
function stepPilot(m, yaw, col) {
  STILL.yaw = yaw;
  STILL.b = m.cr > 0.5 ? B_CROUCH : 0;
  stepMove(m, STILL, col, FRUSEN);
}
var laddning = (d) => d ?? 100;
var stord = (w2, x, z) => w2.jam.some((j) => j.t > w2.t && dist2(j.x, j.z, x, z) < STOR_R);
function jamma(w2, a) {
  if (a.st !== OK || !count(a.inv, "radio")) return;
  take(a.inv, "radio", 1);
  w2.jam.push({ x: a.mv.x, z: a.mv.z, t: w2.t + 45 });
  w2.toast(a, "St\xF6rs\xE4ndaren \xE4r p\xE5 i 45 sekunder. Larmen \xE4r tysta och dr\xF6nare faller ner.", "crime");
  w2.snd("jam", a.mv.x, a.mv.y + 1, a.mv.z, 15);
}
function startaDron(w2, a) {
  const it = held(a), m = a.mv;
  if (!it || it.k !== "drone" || a.car || a.dr || a.sits || m.sw || m.lad > 0) return null;
  if (m.tn) {
    w2.toast(a, "Ingen signal h\xE4r nere", "bad");
    return null;
  }
  if (laddning(it.d) < 15) {
    w2.toast(a, "Batteriet \xE4r n\xE4stan tomt. Det laddas medan du b\xE4r dr\xF6naren.", "bad");
    return null;
  }
  let x = m.x + fwdX(a.yaw) * 0.95, z = m.z + fwdZ(a.yaw) * 0.95, y = m.y + 1.35;
  const e = w2.eye(a), P2 = { x, z };
  if (!w2.col.los(e.x, e.y, e.z, x, y, z, F_MOVE) || w2.col.pushOut(P2, DRON_R, y, y + 0.14, N)) {
    x = m.x;
    z = m.z;
    y = m.y + 2.15;
  }
  if (w2.col.ceiling(x, z, 0.35, m.y + 1.1) < m.y + 4.5) {
    w2.toast(a, "F\xF6r l\xE5gt i tak. G\xE5 ut och starta dr\xF6naren d\xE4r.", "bad");
    return null;
  }
  if (stord(w2, x, z)) {
    w2.toast(a, "N\xE5got st\xF6r signalen h\xE4r", "bad");
    return null;
  }
  const d = { id: w2.id(), own: a.id, team: a.team, slot: a.sel, x, y, z, vx: 0, vy: 3, vz: 0, yaw: a.yaw, pitch: -0.25, hp: DRON_HP, bat: laddning(it.d), lamp: false, varm: false, st: 0, sig: 1, t: 0, hx: m.x + fwdX(a.yaw) * 0.95, hy: m.y, hz: m.z + fwdZ(a.yaw) * 0.95, mal: null, hinder: 0, pingT: -9, varn: [], fynd: [], ev: -1, hist: [] };
  if (!w2.col.los(e.x, e.y, e.z, d.hx, e.y, d.hz, F_MOVE)) {
    d.hx = m.x;
    d.hz = m.z;
  }
  a.inv[a.sel] = null;
  a.dr = d.id;
  a.act = null;
  a.ads = 0;
  a.rel = 0;
  a.emote = 0;
  a.emT = 0;
  w2.dron.set(d.id, d);
  w2.snd("dron_start", x, y, z, 45);
  w2.mark("A", a.id);
  return d;
}
function slappDron(w2, a, ner2 = false) {
  const d = a.dr ? w2.dron.get(a.dr) : void 0;
  a.dr = 0;
  w2.mark("A", a.id);
  if (d && d.st === 0) {
    d.st = ner2 ? 2 : 1;
    d.t = 0;
    d.varm = false;
    d.mal = null;
    d.fynd = [];
    d.ev = -1;
  }
}
function hemma(w2, a, d) {
  w2.dron.delete(d.id);
  if (a.dr === d.id) a.dr = 0;
  const b = Math.round(d.bat);
  if (!a.inv[d.slot]) a.inv[d.slot] = mk("drone", 1, b);
  else w2.giveOrDrop(a, "drone", 1, b);
  w2.snd("dron_hem", d.x, d.y, d.z, 25);
  w2.toast(a, "Dr\xF6naren \xE4r tillbaka. Den laddas medan du b\xE4r den.", "info");
}
function taDron(w2, a, id) {
  const d = w2.dron.get(id);
  if (!d || d.st !== 3) return;
  w2.dron.delete(id);
  w2.giveOrDrop(a, "drone", 1, Math.round(d.bat));
  w2.snd("equip", d.x, d.y, d.z, 12);
  const o2 = w2.actors.get(d.own);
  if (o2 && o2 !== a && o2.team !== a.team) {
    w2.toast(o2, "N\xE5gon tog din dr\xF6nare!", "bad");
    w2.toast(a, d.team === COP ? "Du har tagit polisens dr\xF6nare" : "Du har tagit de kriminellas dr\xF6nare", "good");
  }
}
function hurtDron(w2, d, dmg, by, how) {
  if (d.st === 4 || dmg <= 0 || by && by.team === d.team && by.id !== d.own) return;
  d.hp -= dmg;
  w2.fx("sparks", d.x, d.y, d.z, 70);
  if (by) w2.emit({ e: "hit", to: by.id, d: Math.round(dmg), k: d.hp <= 0 });
  if (d.hp > 0) return;
  const a = w2.actors.get(d.own);
  if (a?.dr === d.id) a.dr = 0;
  d.st = 4;
  d.t = 0;
  d.lamp = d.varm = false;
  d.fynd = [];
  w2.snd("dron_dod", d.x, d.y, d.z, 90);
  if (a) {
    w2.mark("A", a.id);
    w2.toast(a, by ? "Dr\xF6naren blev nedskjuten!" : "Dr\xF6naren kraschade!", "bad");
  }
  if (by && by.team !== d.team) {
    w2.emit({ e: "feed", a: by.name, at: by.team, b: d.team === COP ? "Polisens dr\xF6nare" : "De kriminellas dr\xF6nare", bt: d.team, how, k: "down" });
    if (by.team === CRIME || by.team === COP) w2.score(by.team, 2, "Sk\xF6t ner en dr\xF6nare");
  }
}
function vrak(w2, d) {
  w2.dron.delete(d.id);
  if (d.y < WATER_Y + 0.6) {
    w2.snd("splash", d.x, WATER_Y, d.z, 40);
    w2.fx("water", d.x, WATER_Y, d.z, 60);
    return;
  }
  w2.fx("sparks", d.x, d.y + 0.1, d.z, 90);
  w2.fx("smokebig", d.x, d.y + 0.2, d.z, 120);
  w2.snd("crash", d.x, d.y, d.z, 55, 0.5);
  w2.dropBag([mk("tech", 3), mk("metal", 12)], d.x, d.y, d.z, CIV);
}
var topp = (w2, x, z) => Math.max(WATER_Y, w2.col.ground(x, z, 0.6, 1e3).y);
function mot(w2, d, tx, ty, tz, marsch, dt, blick) {
  const dx = tx - d.x, dz = tz - d.z, h = Math.sqrt(dx * dx + dz * dz), ux = h > 0.01 ? dx / h : 0, uz = h > 0.01 ? dz / h : 0;
  let Y = ty, k = clamp(h / 5, 0, 1);
  if (h > 3) {
    let t = topp(w2, d.x, d.z);
    for (const q of [4, 9, 15]) if (q < h + 2) t = Math.max(t, topp(w2, d.x + ux * q, d.z + uz * q));
    Y = Math.max(ty, t + marsch);
    if (w2.tick % 5 === d.id % 5 && w2.col.raycast(d.x, d.y, d.z, ux, 0, uz, Math.min(8, h), F_MOVE)) d.hinder = w2.t + 0.7;
    if (d.hinder > w2.t) {
      k = 0;
      Y = d.y + 5;
    } else if (d.y < Y - 2.5) k *= 0.35;
  }
  const want = blick ? yawTo(d.x, d.z, blick.x, blick.z) : h > 1.5 ? yawTo(d.x, d.z, tx, tz) : d.yaw, yaw = wrapAngle(d.yaw + clamp(wrapAngle(want - d.yaw), -2.6 * dt, 2.6 * dt)), pp = blick ? clamp(Math.atan2(blick.y - d.y, Math.max(0.5, dist2(d.x, d.z, blick.x, blick.z))), -1.45, 0.3) : -0.3, fx = fwdX(yaw), fz = fwdZ(yaw);
  stepDron(d, (fx * uz - fz * ux) * k, (fx * ux + fz * uz) * k, clamp((Y - d.y) * 0.9, -1, 1), yaw, damp(d.pitch, pp, 3, dt), h > 25 ? DRON_VMAX : DRON_V, w2.col, dt);
  return h;
}
function hem(w2, d, a, dt) {
  const p = a && a.st === OK && !a.mv.tn ? a.mv : null, fri = p && w2.col.ceiling(p.x, p.z, 0.4, p.y + 1.85, a.car) > 1e8, tx = fri ? p.x : d.hx, tz = fri ? p.z : d.hz, ty = fri ? p.y + 1.55 : d.hy + 0.25;
  const h = mot(w2, d, tx, dist2(d.x, d.z, tx, tz) > 2.6 ? ty + 5 : ty, tz, 5, dt);
  if (p && Math.sqrt((p.x - d.x) ** 2 + (p.z - d.z) ** 2) < (a.car ? 2.8 : 1.6) && Math.abs(p.y + 1.4 - d.y) < 1.5) {
    hemma(w2, a, d);
    return;
  }
  if (!fri && h < 1 && d.y < d.hy + 1 || d.t > 100) {
    d.st = 2;
    d.t = 0;
    if (a) w2.toast(a, "Dr\xF6naren st\xE5r d\xE4r du startade den", "info");
  }
}
var synlig = (q) => q.pl && q.pl.some((p) => p) || q.k === "rig" || q.k === "still" || vapenSyns(q) || q.k === "growlamp" && q.p > 0;
var varmt = (q) => HEAT.has(q.k) && (q.k === "dryer" || q.p > 0) || q.k === "kamin" && q.p > 0;
var kyld = (w2, q) => {
  for (const c of w2.deps.values()) if (c.k === "ac" && c.p > 0 && c.team === q.team && Math.abs(c.y - q.y) < 3 && dist2(c.x, c.z, q.x, q.z) < 6) return true;
  return false;
};
function ser2(w2, d, x, y, z, max, genom2 = false, ig = 0) {
  const dx = x - d.x, dy = y - d.y, dz = z - d.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (l > max || l < 0.1 || (dx * D2.x + dy * D2.y + dz * D2.z) / l < KON) return 0;
  if (genom2) return l;
  if (w2.smokes.length && w2.smokeBetween(d.x, d.y, d.z, x, y, z)) return 0;
  return w2.col.los(d.x, d.y - 0.1, d.z, x, y, z, F_SIGHT, ig) ? l : 0;
}
var misstankt = (w2, p) => p.wanted > 0 || p.mask || w2.armed(p) || w2.bases.some((b) => b.ev >= 8 && dist2(b.x, b.z, p.mv.x, p.mv.z) < b.r + 6);
function spana(w2, d) {
  dirFrom(d.yaw, d.pitch, D2);
  const dag = w2.sun() > 0.1;
  d.fynd = [];
  d.ev = -1;
  if (d.team === COP) for (const b of w2.bases) {
    if (dist2(b.x, b.z, d.x, d.z) > DRON_VARM + b.r) continue;
    let syn = 0, varm = 0;
    for (const q of w2.deps.values()) {
      if (!inBase(b, q)) continue;
      if (d.varm && HEAT.has(q.k) && varmt(q)) {
        if (ser2(w2, d, q.x, q.y + 0.4, q.z, kyld(w2, q) ? DRON_KYLD : DRON_VARM, true)) {
          varm++;
          if (d.fynd.length < 24) d.fynd.push([q.id, 1]);
        }
        continue;
      }
      if (!synlig(q)) continue;
      const y = q.y + (q.k === "growlamp" ? -0.15 : q.k === "vapen" ? 0 : 0.6);
      if (ser2(w2, d, q.x, y, q.z, dag || q.k === "growlamp" && q.p > 0 ? DRON_SYN : d.lamp ? DRON_LAMP : 0, false, q.id)) {
        syn++;
        if (d.fynd.length < 24) d.fynd.push([q.id, 0]);
      }
    }
    if (!syn && !varm) continue;
    addEv(w2, b, syn ? 0.26 : 0.2, "dr\xF6nare");
    d.ev = Math.max(d.ev, Math.round(b.ev));
    d.full = (b.src["dr\xF6nare"] ?? 0) >= 39.9;
  }
  for (const p of w2.players(d.team === COP ? CRIME : COP)) {
    if (p.st !== OK && p.st !== DOWN || p.mv.tn || d.team === COP && !misstankt(w2, p)) continue;
    const y = p.car ? p.mv.y + 1.1 : p.mv.y + 1.3 - 0.5 * p.mv.cr, l = ser2(w2, d, p.mv.x, y, p.mv.z, dag ? 90 : d.varm ? 70 : d.lamp ? 36 : p.lamp || p.car ? 60 : 12, false, p.car);
    if (!l || w2.smalter(p) && p.seenT > 2 && l > 9) continue;
    d.fynd.push([p.id, 2]);
    if (d.team === COP && p.wanted > 0) {
      p.hunt += Math.min(0.2, p.seenT);
      p.seenT = 0;
    }
    if ((d.team === CRIME || p.wanted > 0) && w2.t - d.pingT > 2.5) {
      d.pingT = w2.t;
      w2.emit({ e: "ping", tm: d.team, x: p.mv.x, y: p.mv.y + 1, z: p.mv.z, k: "enemy", a: d.own });
    }
  }
}
function hetaPunkter(w2, d) {
  const o2 = [], r = (n3) => Math.round(n3 * 10) / 10;
  if (!d.varm) return o2;
  dirFrom(d.yaw, d.pitch, D2);
  for (const q of w2.deps.values()) {
    if (!varmt(q) || dist2(q.x, q.z, d.x, d.z) > DRON_VARM) continue;
    const l = Math.hypot(q.x - d.x, q.y - d.y, q.z - d.z);
    if (l > (kyld(w2, q) ? DRON_KYLD : DRON_VARM) || l > 6 && ((q.x - d.x) * D2.x + (q.y - d.y) * D2.y + (q.z - d.z) * D2.z) / l < 0.3) continue;
    o2.push([r(q.x), r(q.y + (q.k === "growlamp" ? -0.1 : 0.5)), r(q.z), q.k === "dryer" ? 0.5 : q.k === "growlamp" ? 0.8 : 1]);
    if (o2.length > 47) break;
  }
  return o2;
}
function stepDronar(w2, dt) {
  if (!w2.dron.size) return;
  const syn = w2.tick % 6 === 5, sek = w2.tick % 30 === 11;
  for (const d of [...w2.dron.values()]) {
    const a = w2.actors.get(d.own);
    d.t += dt;
    if (d.st < 3) {
      d.bat = Math.max(0, d.bat - dt * 100 * (d.lamp ? 1.12 : 1) * (d.varm ? 1.08 : 1) / DRON_TID);
      d.hist.push(w2.t, d.x, d.y, d.z);
      if (d.hist.length > 72) d.hist.splice(0, 4);
    }
    if (d.st === 0) {
      const l = a ? Math.hypot(a.mv.x - d.x, a.mv.y - d.y, a.mv.z - d.z) : 1e9;
      d.sig = clamp((DRON_RACK - l) / 55, 0, 1);
      if (!a || a.dr !== d.id) {
        d.st = 1;
        d.t = 0;
      } else if (stord(w2, d.x, d.z)) {
        slappDron(w2, a, true);
        w2.toast(a, "Signalen \xE4r borta! Dr\xF6naren g\xE5r ner d\xE4r den \xE4r.", "bad");
        w2.saga("drstor" + d.id, 60, d.team === COP ? CRIME : COP, "Dr\xF6naren tappade signalen och g\xE5r ner", "good");
      } else if (d.sig <= 0) {
        slappDron(w2, a);
        w2.toast(a, "F\xF6r l\xE5ngt bort. Dr\xF6naren flyger hem.", "bad");
      } else if (d.bat <= 4 + l * 0.06) {
        slappDron(w2, a);
        w2.toast(a, "Batteriet \xE4r n\xE4stan slut. Dr\xF6naren flyger hem.", "bad");
      } else if (d.mal) {
        const q = d.mal;
        q.t += dt;
        const v = q.v + q.t * 0.42, h = mot(w2, d, q.x + Math.cos(v) * q.r, q.y, q.z + Math.sin(v) * q.r, 9, dt, dist2(d.x, d.z, q.x, q.z) < q.r + 26 ? { x: q.x, y: q.y - q.h, z: q.z } : void 0);
        void h;
        if (dist2(d.x, d.z, q.x, q.z) > q.r + 8) q.t = 0;
      }
      if (syn && d.st === 0) spana(w2, d);
    } else if (d.st === 1) {
      if (d.bat <= 0 || stord(w2, d.x, d.z)) {
        d.st = 2;
        d.t = 0;
      } else hem(w2, d, a, dt);
    } else if (d.st === 2) {
      stepDron(d, 0, 0, -0.34, d.yaw, damp(d.pitch, 0, 2, dt), 0, w2.col, dt);
      const g = w2.col.ground(d.x, d.z, DRON_R * 0.8, d.y + 0.12).y;
      if (g < WATER_Y && d.y < WATER_Y + 0.7) {
        if (a) w2.toast(a, "Dr\xF6naren landade i vattnet", "bad");
        vrak(w2, { ...d, y: WATER_Y });
        continue;
      }
      if (d.y < g + 0.24) {
        d.st = 3;
        d.t = 0;
        d.y = g + 0.2;
        d.vx = d.vy = d.vz = 0;
        d.lamp = false;
        w2.snd("dron_hem", d.x, d.y, d.z, 25);
      }
    } else if (d.st === 3) {
      d.bat = Math.max(0, d.bat);
      if (d.t > LIGGER && !w2.actorNear(d.x, d.z, 14)) w2.dron.delete(d.id);
      continue;
    } else {
      d.vy -= 15 * dt;
      d.vx *= 1 - 0.5 * dt;
      d.vz *= 1 - 0.5 * dt;
      d.yaw = wrapAngle(d.yaw + 11 * dt);
      d.pitch = damp(d.pitch, -0.9, 3, dt);
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      w2.col.pushOut(d, DRON_R, d.y, d.y + 0.14, N);
      d.y += d.vy * dt;
      const g = Math.max(WATER_Y, w2.col.ground(d.x, d.z, 0.2, d.y + 0.5 - d.vy * dt).y);
      if (d.y <= g + 0.1 || d.t > 8) {
        d.y = g;
        vrak(w2, d);
      }
      continue;
    }
    if (sek && d.st < 3) {
      for (const p of w2.players(d.team === COP ? CRIME : COP)) if (!p.bot && p.st === OK && !d.varn.includes(p.id) && Math.hypot(p.mv.x - d.x, p.mv.y - d.y, p.mv.z - d.z) < 52) {
        d.varn.push(p.id);
        w2.toast(p, d.team === COP ? "En polisdr\xF6nare surrar i n\xE4rheten. Skjut ner den, st\xF6r den eller h\xE5ll dig under tak." : "En dr\xF6nare surrar i n\xE4rheten. N\xE5gon spanar p\xE5 er.", "bad");
      }
    }
  }
}
function flygSteg(w2, a, i) {
  const d = w2.dron.get(a.dr);
  if (!d || d.st !== 0 || a.st !== OK || a.stun > 0 || a.hands || a.car || a.mv.sw || a.bot && !d.mal) {
    slappDron(w2, a);
    return false;
  }
  stepPilot(a.mv, a.yaw, w2.col);
  if (a.bot) return true;
  d.varm = (i.b & B_AIM) !== 0 && (i.b & B_DRON) !== 0;
  const v = styrDron(d, i, w2.col);
  if (v > 8) {
    w2.snd("dron_small", d.x, d.y, d.z, 35);
    hurtDron(w2, d, (v - 8) * 2.2, null, "crash");
  }
  return true;
}
function dronDa(d, t) {
  const h = d.hist;
  for (let i = h.length - 4; i >= 0; i -= 4) if (h[i] <= t) {
    const j = i + 4;
    if (j >= h.length) break;
    const k = clamp((t - h[i]) / Math.max(1e-4, h[j] - h[i]), 0, 1), L = (q) => h[i + q] + (h[j + q] - h[i + q]) * k;
    return { x: L(1), y: L(2), z: L(3) };
  }
  return d;
}
function laddaDronare(w2) {
  for (const a of w2.players()) for (const s of a.inv) if (s && s.k === "drone" && s.d !== void 0) {
    s.d = Math.min(100, Math.round(s.d) + 1);
    if (s.d >= 100) delete s.d;
  }
}

// src/shared/sim/uses.ts
var D3 = { x: 0, y: 0, z: 0 };
var tool = (a, k) => count(a.inv, k) > 0;
var LETA = "Leta igenom bokhyllan";
function linLedig(w2, id) {
  const k = LINA + w2.col.linor.findIndex((l) => l.id === id);
  for (const q of w2.actors.values()) if (q.mv.lad === k) return false;
  return true;
}
function findUse(w2, a, want) {
  if (a.st !== OK || a.stun > 0 || a.hands || a.dr) return null;
  const me = a.mv;
  if (a.car) return null;
  if (a.sits) return want && want.k !== "sitt" ? null : { k: "sitt", id: a.sits.id, label: "Res dig", dur: 0, q: 0, x: me.x, y: me.y + 1, z: me.z, sub: vila(w2, a) };
  const e = w2.eye(a);
  dirFrom(a.ay, a.ap, D3);
  let best = null;
  const crime = a.team === CRIME, cop = a.team === COP;
  const add = (k, id, label, dur, x, y, z, r = 2.6, wide = 0.75, o2 = {}) => {
    const px = x - e.x, py = y - e.y, pz = z - e.z, d = Math.hypot(px, pz);
    if (d > r || Math.abs(y - me.y - 1) > 2.1) return;
    if (want) {
      if (k === want.k && (want.id < 0 || id === want.id) && (!best || d < best.q)) best = { k, id, label, dur, q: d, x, y, z, ...o2 };
      return;
    }
    const t = Math.max(0, px * D3.x + py * D3.y + pz * D3.z);
    const miss = Math.hypot(e.x + D3.x * t - x, e.y + D3.y * t - y, e.z + D3.z * t - z);
    if (miss > wide + (d < 1 ? 0.5 : 0)) return;
    const q = miss + d * 0.16;
    if (!best || q < best.q) best = { k, id, label, dur, q, x, y, z, ...o2 };
  };
  const sits = (id, s) => {
    if (Math.abs(s.x - me.x) > 2.3 || Math.abs(s.z - me.z) > 2.3 || Math.abs(s.y - me.y) > 0.9 || w2.sitsTagen(s.x, s.z, s.y, a)) return;
    const fl = Math.hypot(D3.x, D3.z);
    add("sitt", id, "S\xE4tt dig", 0, s.x, clamp(e.y + (fl > 0.05 ? D3.y / fl : -9) * Math.hypot(s.x - e.x, s.z - e.z), s.y + 0.35, s.y + 1.15), s.z, 2, 0.42);
  };
  const vaska = (c) => {
    if (Math.abs(c.x - me.x) > 3.5 || Math.abs(c.z - me.z) > 3.5) return;
    if (nItems(c.s) === 1) {
      const q = c.s.find((s) => s);
      add("grab", c.id, `Plocka upp ${itemName(q.k).toLowerCase()}${q.n > 1 ? ` \xD7 ${q.n}` : ""}`, 0, c.x, c.y + 0.2, c.z, 2.6, 0.7);
    } else add("open", c.id, c.ev ? "Beslagsv\xE4ska" : "V\xE4ska", 0, c.x, c.y + 0.2, c.z, 2.6, 0.7);
  };
  for (const b of w2.actors.values()) {
    if (b === a || b.gone || b.st === JAIL || Math.abs(b.mv.x - me.x) > 4 || Math.abs(b.mv.z - me.z) > 4) continue;
    const y = b.mv.y + (b.st === DOWN || b.st === DEAD ? 0.35 : 1.2), p = b.mv;
    if (b.kind === "pl") {
      if (b.car) continue;
      if (b.team === a.team && b.st === DOWN) add("revive", b.id, `Hj\xE4lp upp ${b.name}`, 4, p.x, y, p.z, 2.4, 1.1);
      else if (cop && b.team === CRIME && (b.st === DOWN || b.stun > 0 || b.hands)) add("cuff", b.id, `Grip ${b.name}`, b.st === DOWN ? 2 : 1.6, p.x, y, p.z, 2.4, 1.2);
      else if (crime && b.team === COP && b.st === DOWN) add("strip", b.id, "Ta polisens utrustning", 3, p.x, y, p.z, 2.3, 1);
      continue;
    }
    if (b.st !== OK) continue;
    if (b.kind === "dealer" && crime) add("shop", b.id, "Handla med Rostig", 0, p.x, y, p.z, 3.4, 1);
    else if (b.kind === "buyer") {
      if (crime) add("trade", b.id, "Handla med byn", 0, p.x, y, p.z, 3.6, 1.1);
      else add("ask", b.id, "Fr\xE5ga ut", 2.5, p.x, y, p.z, 3.4, 1);
    } else if (b.kind === "desk" && cop) add("desk", b.id, "L\xE4gesrapport", 0, p.x, y, p.z, 3, 0.9);
    else if (b.kind === "bartender") add("beer", b.id, "K\xF6p en l\xE4tt\xF6l, 60 kr", 0, p.x, y, p.z, 2.9, 0.9);
    else if (b.key === "kund" && cop) {
      if (!b.ai.klar) add("visit", b.id, `Visitera ${b.name}`, 2, p.x, y, p.z, 2.6, 0.9);
    } else if (b.kind === "ped" || b.kind === "dancer" || b.kind === "seller") {
      const s = b.kind === "seller" && !b.npc?.mood && !w2.armed(a) ? SNACK[b.key] : void 0;
      if (s) add("snack", b.id, `K\xF6p ${s.n}, ${s.p} kr`, 0, p.x, y, p.z, 3.3, 1);
      else if (cop) add("ask", b.id, "Fr\xE5ga ut vittne", 2, p.x, y, p.z, 2.6, 0.8);
      else if (crime && b.npc && b.npc.robbed < w2.t && (w2.armed(a) || heldK(a) === "knife" || heldK(a) === "bat")) add("mug", b.id, "R\xE5na", 2.5, p.x, y, p.z, 2.6, 0.8, { bad: true });
    }
  }
  const under = me.tn ? w2.col.gangar.find((g) => g.id === me.tn) : void 0;
  if (me.tn) {
    if (under) {
      gangUse(w2, a, add);
      for (const c of w2.conts.values()) if (c.k === "bag" && under.inne(c.x, c.y + 0.2, c.z)) vaska(c);
    }
    return best;
  }
  w2.m.doors.forEach((q, i) => {
    if (Math.abs(q.x - me.x) > 4.5 || Math.abs(q.z - me.z) > 4.5) return;
    const d = w2.doors[i], y = q.y + 1.15, W = Math.max(0.85, q.w * 0.5);
    if (d.open) {
      if (q.look !== "vault") add("door", i, "St\xE4ng", 0, q.x, y, q.z, 2.6, W);
      return;
    }
    if (!d.lock || cop && q.lock !== "vault") {
      if (q.lock === "cell" && cop && [...w2.actors.values()].some((b) => b.st === JAIL)) return;
      add("door", i, q.lock === "staff" && crime ? "\xD6ppna (personal)" : "\xD6ppna", 0, q.x, y, q.z, 2.9, W + 0.2);
      return;
    }
    if (!crime) return;
    if (q.lock === "vault") {
      if (tool(a, "drill")) add("drill", i, "Borra upp valvet", 34, q.x, y, q.z, 3, 1.4, { bad: true, arg: 1 });
      else add("info", i, "Valv: kr\xE4ver borrmaskin eller spr\xE4ngdeg", 0, q.x, y, q.z, 3, 1.4, { bad: true });
      return;
    }
    const j = q.lock === "cell" && [...w2.actors.values()].some((b) => b.st === JAIL && b.team === CRIME && dist2(b.mv.x, b.mv.z, q.x, q.z) < 8);
    if (tool(a, "pickset")) add("pick", i, j ? "Bryt ut din kompis" : "Dyrka upp", q.lock === "cell" ? 7 : q.lock === "police" ? 9 : 5, q.x, y, q.z, 2.7, W + 0.2, { bad: true });
    else add("info", i, "L\xE5st. Kr\xE4ver dyrkset.", 0, q.x, y, q.z, 2.7, W + 0.2, { bad: true });
  });
  for (const d of w2.deps.values()) {
    if (Math.abs(d.x - me.x) > 4 || Math.abs(d.z - me.z) > 4) continue;
    const f = DEPLOY[d.k], own3 = d.team === a.team;
    const y = f.at === "ceil" ? d.y - f.h / 2 : f.at === "wall" ? d.y : d.y + Math.min(1.1, f.h * 0.6);
    for (let i = egnaSitsar(d.k) - 1; i >= 0; i--) {
      const s = egenSits(d, i);
      sits(egetId(d.id, i), s);
    }
    if (f.use === "door") {
      const L = f.at === "lucka", dy = L ? d.y + 0.06 : d.y + 1.1;
      if (own3) {
        add("dep", d.id, (d.on ? "St\xE4ng" : "\xD6ppna") + (L ? " luckan" : ""), 0, d.x, dy, d.z, 2.9, L ? me.lad > 0 && !d.on ? 2.8 : 0.85 : f.w * 0.55 + 0.3);
        if (L && d.on) add("dep", d.id, "St\xE4ng luckan", 0, d.x + Math.sin(d.yaw) * 0.54, d.y + 0.6, d.z + Math.cos(d.yaw) * 0.54, 2.9, 0.6);
      } else if (cop && !d.on && w2.bases.some((b) => b.state === "raid" && dist2(b.x, b.z, d.x, d.z) < b.r + (f.link ? 28 : 14))) {
        if (d.k === "lonn") add("leta", d.id, LETA, 3, d.x, dy, d.z, 2.7, 0.8);
        else add("info", d.id, `Sl\xE5 in ${f.link ? "grinden" : L ? "luckan" : "d\xF6rren"} med murbr\xE4cka, skott eller spr\xE4ngdeg`, 0, d.x, dy, d.z, 2.6, f.link ? 2 : 0.9, { bad: true });
      }
      continue;
    }
    if (f.use === "tunnel") {
      luckUse(w2, a, d, add);
      continue;
    }
    if (d.k === "rug" && cop && w2.bases.some((b) => b.state === "raid" && dist2(b.x, b.z, d.x, d.z) < b.r + 14)) add("matta", d.id, "Titta under mattan", 1.5, d.x, d.y + 0.1, d.z, 2.6, 0.9);
    if (own3) {
      const wd = Math.max(0.5, f.w * 0.45);
      if (f.use === "store") add("open", d.id, f.n, 0, d.x, y, d.z, 2.7, wd);
      else if (f.use === "plant") plantUse(w2, a, d, add);
      else if (f.use === "tank") add("info", d.id, `Vatten: ${Math.floor(d.wtr)} liter`, 0, d.x, y, d.z, 2.4, 0.7);
      else if (f.use === "pc") add("pc", d.id, d.p > 0.4 ? "Anv\xE4nd datorn" : "Datorn saknar str\xF6m", 0, d.x, y, d.z, 2.5, 0.8);
      else if (f.use === "switch") add("toggle", d.id, d.on ? "Sl\xE5 av" : "Sl\xE5 p\xE5", 0, d.x, y, d.z, 2.5, 0.5);
      else if (f.use === "bed") add("bed", d.id, a.bed === d.id ? "Du vaknar h\xE4r" : "G\xF6r till din s\xE4ng", 0, d.x, y, d.z, 2.3, 0.8);
      else if (f.use === "bench") add("bench", d.id, "Tillverka", 0, d.x, y, d.z, 2.7, 1);
      else if (f.use === "text") add("text", d.id, "Skriv p\xE5 skylten", 0, d.x, y, d.z, 3, 0.8);
      else if (f.use === "sensor") add("vakt", d.id, "St\xE4ll om vakten", 0, d.x, y, d.z, 2.5, 0.4, { sub: `Nu: ${VAKT[d.v ?? 0].toLowerCase()}` });
      else if (f.use === "dorrm") add("oppnare", d.id, "St\xE4ll om d\xF6rr\xF6ppnaren", 0, d.x, d.y, d.z, 2.9, 0.4, { sub: d.p > 0.4 ? `Nu: ${OPPNARE[d.v ?? 0].toLowerCase()}` : "Saknar str\xF6m" });
      else if (f.use === "panik") add("panik", d.id, d.v ? "S\xE4tt p\xE5 allt igen" : "PANIK! Sl\xE4ck och st\xE4ng allt", 0, d.x, y, d.z, 2.7, 0.45, { bad: !d.v });
      else if (f.use === "vapen") vapenUse(a, d, add);
      else if (f.use === "klad") add("klad", d.id, "Byt kl\xE4der", 0, d.x, y, d.z, 2.7, 0.7, kladHint(w2, a, { pris: 0, x: d.x, z: d.z }));
      else if (f.el && d.k !== "cam") add("toggle", d.id, d.on ? "Sl\xE5 av" : "Sl\xE5 p\xE5", 0, d.x, y, d.z, 2.4, 0.45);
    } else if (cop && d.k === "saljlucka" && !w2.bases.some((b) => b.state === "raid" && dist2(b.x, b.z, d.x, d.z) < b.r + 14)) provUse(w2, a, d, add);
    else if (cop && w2.bases.some((b) => b.state === "raid" && dist2(b.x, b.z, d.x, d.z) < b.r + 14)) {
      const h = (d.pl ? d.pl.some((p) => p) : false) || d.s && nItems(d.s) > 0 || f.hot && d.k !== "planter";
      if (h || d.k === "shelf") add(h ? "seize" : "leta", d.id, d.pl ? "Beslagta odlingen" : d.k === "shelf" ? LETA : `Genoms\xF6k ${f.n.toLowerCase()}`, d.k === "safebox" ? 7 : 3, d.x, y, d.z, 2.7, Math.max(0.6, f.w * 0.5));
    } else if (crime && f.cop && !own3) add("info", d.id, f.n, 0, d.x, y, d.z, 2, 0.4);
  }
  for (const q of w2.dron.values()) if (q.st === 3) add("dron", q.id, q.own === a.id ? "Ta upp din dr\xF6nare" : q.team === a.team ? "Ta upp dr\xF6naren" : "Ta dr\xF6naren", 0.7, q.x, q.y + 0.1, q.z, 2.6, 0.7);
  for (const c of w2.conts.values()) {
    if (c.k === "trunk" || Math.abs(c.x - me.x) > 3.5 || Math.abs(c.z - me.z) > 3.5) continue;
    if (c.k === "bag") {
      vaska(c);
      continue;
    }
    if (c.k === "loot" && nItems(c.s) === 0) continue;
    add("open", c.id, LOOT[c.lk ?? "crate"] ?? "L\xE5da", 0, c.x, c.y + 0.5, c.z, 2.6, 0.7);
  }
  for (const c of w2.cars.values()) {
    const dx = c.x - me.x, dz = c.z - me.z;
    if (dx * dx + dz * dz > 25 || c.hp <= 0) continue;
    const d = CARS[c.k];
    const fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
    const vel = Math.hypot(c.vx, c.vz);
    if (vel > 4) continue;
    const b = -(dx * fx + dz * fz), s = -(dx * -fz + dz * fx);
    const back = b < -d.hl * 0.72 && Math.abs(s) < d.hw + 0.5;
    if (back && d.trunk && !d.two) {
      const own3 = c.team === CIV_ || c.team === a.team || !c.lock;
      add(own3 ? "open" : "info", c.cont, d.n === "Pickup" || c.k === "epa" ? "Flaket" : "Bagageutrymmet", 0, c.x - fx * d.hl, c.y + 0.9, c.z - fz * d.hl, 2.6, d.hw + 0.4);
      if (c.k !== "armored") continue;
    }
    if (c.k === "armored") {
      if (crime && back) {
        if (w2.van.st === 1) {
          if (tool(a, "drill")) add("van", c.id, "Borra upp bakd\xF6rren", 18, c.x - fx * d.hl, c.y + 1.3, c.z - fz * d.hl, 3, 1.3, { bad: true });
          else add("info", c.id, "Kr\xE4ver borrmaskin eller spr\xE4ngdeg", 0, c.x - fx * d.hl, c.y + 1.3, c.z - fz * d.hl, 3, 1.3, { bad: true });
        }
      }
      continue;
    }
    if (cop && c.seats.some((q) => {
      const o2 = w2.actors.get(q);
      return o2 && o2.team === CRIME && vel < 1.8;
    })) {
      const o2 = w2.actors.get(c.seats.find((q) => w2.actors.get(q)?.team === CRIME));
      add("drag", o2.id, `Dra ut ${o2.name}`, 1.7, c.x - fz * s * 0.5, c.y + 0.9, c.z + fx * s * 0.5, 3, 1.6);
      continue;
    }
    const side = clamp(s, -d.hw, d.hw), bb = clamp(b, -d.hl * 0.6, d.hl * 0.6);
    const X = c.x + fx * bb - fz * side, Z = c.z + fz * bb + fx * side;
    if (c.lock && !(cop && c.team === COP)) {
      if (crime || cop) {
        if (tool(a, "pickset")) add("carpick", c.id, "Dyrka upp bilen", 4, X, c.y + 0.8, Z, 2.4, 1, { bad: true });
        else add("info", c.id, "L\xE5st bil. Kr\xE4ver dyrkset.", 0, X, c.y + 0.8, Z, 2.4, 1, { bad: true });
      }
      continue;
    }
    const st = b > d.hl * 0.1 || d.two || c.seats.length < 3 ? s < 0 || d.two ? 0 : 1 : s < 0 ? 2 : 3;
    const free = !c.seats[0] ? 0 : c.seats[st] ? c.seats.indexOf(0) : st;
    if (free >= 0) {
      const dr = free === 0;
      add("car", c.id, dr ? c.team === COP && crime ? "Stj\xE4l polisbilen" : "K\xF6r" : "\xC5k med", 0, X, c.y + 0.8, Z, 2.4, 1, { arg: free });
    }
  }
  w2.m.heists.forEach((h, i) => {
    if (Math.abs(h.x - me.x) > 4 || Math.abs(h.z - me.z) > 4) return;
    const u = heistUse(w2, a, i);
    if (u) add(u.k, i, u.label, u.dur, h.x, h.y + (h.k === "safe" ? 0.6 : 1), h.z, h.r + 1.1, 1, { bad: u.bad, sub: [u.sub, u.dur && !a.mask ? "Utan mask k\xE4nner folk igen dig" : ""].filter(Boolean).join(" \xB7 ") || void 0 });
  });
  w2.m.extracts.forEach((q, i) => {
    if (dist2(q.x, q.z, me.x, me.z) > q.r + 1.5) return;
    const s = w2.ext[i];
    if (crime) {
      if (s.st === "idle") add("call", i, `Ring in ${q.name.toLowerCase()}`, 2, me.x + D3.x, me.y + 1, me.z + D3.z, 9, 9);
      else if (s.st === "here") add("load", i, `Lasta p\xE5 ${q.name.toLowerCase()}`, 2.2, me.x + D3.x, me.y + 1, me.z + D3.z, 9, 9);
      else add("info", i, s.st === "called" ? `${q.name} kommer om ${Math.ceil(s.t)} s` : `${q.name} \xE4r tillbaka om ${Math.ceil(s.t)} s`, 0, me.x + D3.x, me.y + 1, me.z + D3.z, 9, 9);
    }
  });
  const hq = w2.m.hq;
  if (cop) {
    add("armory", 0, "Vapenf\xF6rr\xE5det", 0, hq.armory.x, hq.armory.y + 1.1, hq.armory.z, 3, 1.3);
    if (count(a.inv, "evid") > 0) add("evid", 0, `L\xE4mna in beslag (${count(a.inv, "evid")} p)`, 1.2, hq.evidence.x, hq.evidence.y + 1, hq.evidence.z, 3.6, 2);
    add("board", 0, "Spaningstavlan", 0, hq.board.x, hq.board.y + 1.5, hq.board.z, 3.2, 1.6);
  }
  larmUse(w2, a, add);
  for (const l of w2.col.linor) if (Math.abs(l.ax - me.x) < 3 && Math.abs(l.az - me.z) < 3 && Math.abs(l.ay - LIN_FOT - me.y) < 1.4) add(linLedig(w2, l.id) ? "lina" : "info", l.id, linLedig(w2, l.id) ? "\xC5k linan" : "N\xE5gon \xE5ker redan, v\xE4nta", linLedig(w2, l.id) ? 0.25 : 0, l.ax + l.ux * LIN_PA, linY(l, LIN_PA) - LIN_FOT + LIN_GREPP - 0.25, l.az + l.uz * LIN_PA, 2.5, 0.85, { sub: `Till ${takNamn(w2.m, w2.m.tak.vagar.find((v) => v.k === "lina" && v.i === l.id)?.till ?? -1)}` });
  for (const q of w2.m.klad) if (q.t === a.team) add("klad", 0, q.pris ? `K\xF6p nya kl\xE4der, ${q.pris} kr` : cop ? "Byt uniform" : "Byt kl\xE4der", 0, q.x, q.y + 1.2, q.z, 2.9, q.v + 0.3, kladHint(w2, a, q));
  if (crime) {
    const h = w2.m.hideout;
    add("bench", 0, "Tillverka", 0, h.bench.x, h.bench.y + 0.9, h.bench.z, 2.8, 1);
    add("hstash", 0, "G\xF6mst\xE4llets l\xE5da", 0, h.stash.x, h.stash.y + 0.5, h.stash.z, 2.8, 0.9);
  }
  for (const c of w2.calls) if (cop && dist2(c.x, c.z, me.x, me.z) < 4.5) add("job", c.id, CALLS[c.k] ?? "Ta hand om det", 3, me.x + D3.x, me.y + 1, me.z + D3.z, 9, 9);
  for (const p of w2.m.props) {
    if (Math.abs(p.x - me.x) > 3 || Math.abs(p.z - me.z) > 3) continue;
    if (p.t === "pump") add("fuel", p.id, "Tanka 10 liter, 120 kr", 1, p.x, p.y + 1, p.z, 2.6, 0.8);
    else if (p.t === "vending") add("soda", p.id, "Energidryck, 40 kr", 0, p.x, p.y + 1, p.z, 2.4, 0.7);
  }
  sitsar(w2.m).forEach((s, i) => sits(i, s));
  return best;
}
function provUse(w2, a, d, add) {
  if ((a.mv.x - d.x) * Math.sin(d.yaw) + (a.mv.z - d.z) * Math.cos(d.yaw) < 0.2) return;
  const y = d.y + 0.5, info = (t, sub) => add("info", d.id, t, 0, d.x, y, d.z, 2.7, 0.8, { bad: true, sub }), pris = provPris(w2, d), v = Math.ceil((d.ku?.prov ?? 0) - w2.t);
  if (!d.on) info("Luckan \xE4r st\xE4ngd");
  else if (a.look.uni !== 4) info("De s\xE4ljer inte till uniformer", "Byt till Civil spanare p\xE5 polishuset");
  else if (a.inv[S_VEST]) info("Ta av v\xE4sten innan du handlar", "Det st\xE5r POLIS p\xE5 den");
  else if (!civil(w2, a)) info("G\xF6m vapnet innan du handlar");
  else if (!pris) info("Sluts\xE5lt");
  else if (v > 0) info("Du har nyss handlat h\xE4r", `V\xE4nta ${v} s`);
  else add("provkop", d.id, "Provk\xF6p", 2.5, d.x, y, d.z, 2.7, 0.8, { sub: `${kr(pris)} ur anslaget` });
}
var vila = (w2, a) => a.wanted > 0 ? a.sits.id < 0 ? "" : a.mask ? "Ta av masken s\xE5 sm\xE4lter du in" : a.seenT < 2 ? "Polisen ser dig!" : "Du sm\xE4lter in bland folket" : a.hp < 100 ? a.hurtT > 5 ? "Du vilar och l\xE4ker" : "" : "";
var CIV_ = 0;
var LOOT = { trash: "Sopcontainer", crate: "Tr\xE4l\xE5da", tool: "Verktygsl\xE5da", weapon: "Vapenl\xE5da", tech: "Tekniksk\xE5p" };
var CALLS = { theft: "Ta fast snattaren", fight: "Avbryt br\xE5ket", elk: "Mota bort \xE4lgen", drunk: "Hj\xE4lp den berusade", park: "Skriv b\xF6ter", noise: "Kontrollera st\xF6rningen" };
var plantPos = (d, i) => {
  const lx = i % 2 ? 0.4 : -0.4, lz = i < 2 ? -0.4 : 0.4, c = Math.cos(d.yaw), s = Math.sin(d.yaw);
  return [d.x + lx * c + lz * s, d.z - lx * s + lz * c];
};
function plantUse(w2, a, d, add) {
  const it = held(a);
  d.pl.forEach((p, i) => {
    const [x, z] = plantPos(d, i), y = d.y + 0.6;
    const id = d.id * 4 + i;
    if (!p) {
      if (count(a.inv, "seed")) add("sow", id, "S\xE5 ett fr\xF6", 0.6, x, y, z, 2.7, 0.42);
      else add("info", id, "Tom kruka. Beh\xF6ver fr\xF6.", 0, x, y, z, 2.6, 0.4);
      return;
    }
    const g = `Vuxen till ${Math.floor(Math.min(1, p.gr) * 100)} %  \xB7  Vatten ${Math.round(p.w * 100)} %  \xB7  Gener ${p.g}`;
    if (p.gr >= 1) add("harvest", id, `Sk\xF6rda ${plantYield(p)} knoppar`, 1.1, x, y + 0.4, z, 2.8, 0.5, { sub: g });
    else if (it?.k === "soil" && p.f <= 0) add("feed", id, "Ge n\xE4ring", 0.6, x, y, z, 2.7, 0.45, { sub: g });
    else if (p.gr > 0.5 && !p.cut) add("clone", id, "Ta sticklingar", 1.4, x, y + 0.2, z, 2.7, 0.45, { sub: g });
    else add("info", id, p.w < 0.25 ? "Torstig planta" : d.dose < 0.3 ? "Beh\xF6ver mer ljus" : "V\xE4xer", 0, x, y, z, 2.7, 0.45, { sub: g, bad: p.w < 0.25 || d.dose < 0.3 });
  });
  void w2;
}
function startUse(w2, a, k, id, near4 = false) {
  if (a.act) return false;
  const u = findUse(w2, a, near4 ? { k, id } : void 0);
  if (!u || u.k === "info") {
    if (u?.k === "info" && u.bad) w2.toast(a, u.label, "bad");
    return false;
  }
  const as = k === "open" && u.k === "grab" ? "open" : u.k;
  if (k && as !== k) return false;
  if (u.dur <= 0) {
    finish(w2, a, as, u.id, u.arg ?? 0);
    return true;
  }
  a.act = { k: as, id: u.id, t: 0, dur: actDur(w2, a, u), x: a.mv.x, z: a.mv.z, label: u.label, arg: u.arg };
  a.rel = 0;
  onStart(w2, a);
  return true;
}
function actDur(w2, a, u) {
  void w2;
  void a;
  return u.dur;
}
function onStart(w2, a) {
  const c = a.act;
  const p = a.mv;
  if (c.k === "drill" || c.k === "van" || c.k === "hdrill") w2.snd("drill", p.x, p.y + 1, p.z, 60);
  if (c.k === "pick" || c.k === "carpick") w2.snd("pick", p.x, p.y + 1, p.z, 12);
  if (c.k === "klipp" || c.k === "laga") for (let i = 0; i < 3; i++) w2.later.push({ t: w2.t + 0.1 + i / 3 * c.dur, f: () => {
    if (a.act === c) w2.snd(i ? c.k === "klipp" ? "snip" : "plug" : "luckastal", p.x, p.y + 1, p.z, 14);
  } });
  if (c.k === "mug" || c.k === "visit") {
    const b = w2.actors.get(c.id);
    if (b?.npc) {
      b.npc.hold = 3;
    }
  }
  if (c.k === "pick" || c.k === "drill") {
    const q = w2.m.doors[c.id];
    if (q.lock === "police" || q.lock === "cell") w2.team(COP, "N\xE5gon bryter sig in p\xE5 polishuset!", "bad");
    else if (q.lock === "vault") startAlarm(w2, q.shell, a, "inbrott");
  }
  if (c.k === "hgrab" || c.k === "hpick" || c.k === "hdrill") {
    const h = w2.m.heists[c.id];
    startAlarm(w2, h.shell, a, "r\xE5n");
  }
  if (c.k === "van") w2.team(COP, "V\xE4rdetransporten bryts upp!", "bad");
}
function startHeal(w2, a, k) {
  if (a.act) return;
  if (k !== "energy" && a.hp >= 100) {
    w2.toast(a, "Du \xE4r redan hel", "info");
    return;
  }
  a.act = { k: "heal", id: 0, t: 0, dur: k === "medkit" ? 4 : k === "energy" ? 1 : 2.2, x: a.mv.x, z: a.mv.z, label: k === "energy" ? "Dricker" : "L\xE4gger om" };
  w2.snd(k === "energy" ? "can" : "cloth", a.mv.x, a.mv.y + 1, a.mv.z, 8);
}
function stopUse(a) {
  if (a.act && a.act.k !== "heal") a.act = null;
}
function stepAct(w2, a, dt) {
  const c = a.act;
  if (!c) return;
  if (a.st !== OK || a.stun > 0 || a.car) {
    a.act = null;
    return;
  }
  if (c.k !== "heal" && dist2(a.mv.x, a.mv.z, c.x, c.z) > 1.1) {
    a.act = null;
    return;
  }
  if (c.k === "heal") {
    const k = heldK(a);
    if (ITEMS[k]?.cat !== "med") {
      a.act = null;
      return;
    }
  }
  if (c.k === "revive" || c.k === "cuff" || c.k === "strip" || c.k === "mug" || c.k === "visit" || c.k === "ask" || c.k === "drag") {
    const b = w2.actors.get(c.id);
    if (!b || b.gone || c.k !== "drag" && dist2(b.mv.x, b.mv.z, a.mv.x, a.mv.z) > 3.6 || c.k === "revive" && b.st !== DOWN || c.k === "cuff" && !(b.st === DOWN || b.st === OK && (b.stun > 0 || b.hands)) || c.k === "drag" && !b.car) {
      a.act = null;
      return;
    }
    if (c.k === "cuff" && b.st === OK && c.t > c.dur * 0.45) b.stun = Math.max(b.stun, 0.3);
    if (c.k === "revive") b.stT = Math.max(b.stT, 3);
    if ((c.k === "mug" || c.k === "visit") && b.npc) b.npc.hold = 1;
  }
  c.t += dt;
  if ((c.k === "drill" || c.k === "hdrill" || c.k === "van") && Math.floor(c.t / 1.6) !== Math.floor((c.t - dt) / 1.6)) {
    w2.snd("drill", a.mv.x, a.mv.y + 1, a.mv.z, 60);
    w2.fx("sparks", a.mv.x + fwdX(a.yaw) * 0.9, a.mv.y + 1.1, a.mv.z + fwdZ(a.yaw) * 0.9, 40);
    a.noise = 50;
  }
  if (c.k === "klad" && a.nyk && c.t >= c.dur / 2) {
    kladByt(w2, a);
    if (!a.act) return;
  }
  if (c.t < c.dur) return;
  a.act = null;
  if (c.k === "heal") {
    heal(w2, a);
    return;
  }
  finish(w2, a, c.k, c.id, c.arg ?? 0);
}
function heal(w2, a) {
  const it = held(a);
  if (!it) return;
  const k = it.k;
  if (k === "bandage") a.hp = Math.min(100, a.hp + 25);
  else if (k === "medkit") a.hp = Math.min(100, a.hp + 80);
  else if (k === "energy") {
    a.hp = Math.min(100, a.hp + 10);
    a.mv.st = 1;
    a.food = 45;
  } else return;
  it.n--;
  if (it.n <= 0) a.inv[a.sel] = null;
  w2.emit({ e: "healed", to: a.id, k });
}
function finish(w2, a, k, id, arg2) {
  const p = a.mv;
  const b = w2.actors.get(id);
  switch (k) {
    case "revive":
      if (b) {
        b.st = OK;
        b.hp = 35;
        b.stT = 0;
        b.protect = 1.2;
        w2.toast(b, `${a.name} hj\xE4lpte dig upp`, "good");
        w2.snd("revive", p.x, p.y, p.z, 12);
        w2.mark("A", b.id);
      }
      break;
    case "cuff":
      if (b) w2.jail(b, a);
      break;
    case "dron":
      taDron(w2, a, id);
      break;
    case "drag":
      if (b && b.car) {
        w2.leaveCar(b);
        b.stun = 2.6;
        w2.toast(b, "Du blev utdragen ur bilen", "bad");
      }
      break;
    case "strip":
      if (b) {
        for (const [i, s] of b.inv.entries()) if (s && ["a9", "a12", "a556", "smg", "pump", "rifle", "flash", "smoke", "medkit", "evid", "drone"].includes(s.k)) {
          b.inv[i] = null;
          w2.giveOrDrop(a, s.k, s.n, s.d, s.m);
        }
        w2.crime(a, 3, "v\xE5ld mot tj\xE4nsteman");
      }
      break;
    case "mug":
      if (b?.npc) {
        b.npc.robbed = w2.t + 400;
        const n3 = w2.rng.int(150, 900);
        w2.giveOrDrop(a, "dirty", n3);
        if (w2.rng.chance(0.15)) w2.giveOrDrop(a, "jewel", 1);
        a.stats.earn += n3;
        w2.crime(a, 1, "personr\xE5n");
        b.npc.mood = 2;
        b.npc.t = 9;
        b.npc.fx = a.mv.x;
        b.npc.fz = a.mv.z;
        if (b.key === "kund") ranad(w2, b);
      }
      break;
    case "visit":
      if (b?.npc) {
        b.npc.hold = 0;
        b.hands = false;
        visitera(w2, a, b);
      }
      break;
    case "provkop": {
      const d = w2.deps.get(id);
      if (d) provkop(w2, a, d);
      break;
    }
    case "ask":
      if (b) askPed(w2, a, b);
      break;
    case "klipp":
      klipp(w2, a, id);
      break;
    case "laga":
      laga(w2, a, id);
      break;
    case "lina": {
      const i = w2.col.linor.findIndex((l) => l.id === id);
      if (i >= 0 && !a.car && linLedig(w2, id)) {
        taLina(a.mv, w2.col, i);
        w2.snd("linstart", p.x, p.y + 2, p.z, 34);
      }
      break;
    }
    case "door": {
      const d = w2.doors[id];
      w2.setDoor(id, !d.open);
      break;
    }
    case "pick":
    case "drill": {
      const d = w2.doors[id], q = w2.m.doors[id];
      if (k === "pick" && w2.rng.chance(0.25)) {
        take(a.inv, "pickset", 1);
        w2.toast(a, "Dyrken gick av", "bad");
      }
      d.lock = false;
      w2.setDoor(id, true);
      d.t = w2.t + (q.look === "vault" ? 1e9 : 25);
      w2.crime(a, q.lock === "police" || q.lock === "cell" ? 3 : 1, "inbrott");
      if (q.lock === "cell") {
        for (const c of w2.actors.values()) if (c.st === JAIL && dist2(c.mv.x, c.mv.z, q.x, q.z) < 8) {
          w2.release(c, true);
          w2.score(CRIME, 5, "Fritagning");
        }
      }
      if (q.lock !== "police" && q.lock !== "cell") w2.emit({ e: "_break", id: a.id, shell: q.shell, x: q.x, z: q.z });
      break;
    }
    case "carpick": {
      const c = w2.cars.get(id);
      if (c) {
        c.lock = false;
        w2.mark("V", c.id);
        w2.crime(a, 1, "bilst\xF6ld");
        w2.snd("cardoor", c.x, c.y, c.z, 20);
        if (w2.rng.chance(0.2)) take(a.inv, "pickset", 1);
      }
      break;
    }
    case "car": {
      const c = w2.cars.get(id);
      if (c) {
        if (c.team === COP && a.team === CRIME) w2.crime(a, 2, "st\xF6ld av polisbil");
        w2.enterCar(a, c, arg2);
      }
      break;
    }
    case "van":
      w2.emit({ e: "_van", id: a.id });
      break;
    case "grab": {
      const c = w2.conts.get(id), i = c ? c.s.findIndex((q) => q) : -1, it = c?.s[i];
      if (!c || !it) break;
      const S3 = store(w2, a, id);
      if (!S3) break;
      const left = give(a, it.k, it.n, it.d, it.m);
      if (left < it.n) w2.emit({ e: "got", to: a.id, k: it.k, n: it.n - left });
      if (left) {
        it.n = left;
        w2.toast(a, "Ryggs\xE4cken \xE4r full", "bad");
      } else c.s[i] = null;
      touch(w2, a, S3);
      break;
    }
    case "open": {
      const c = w2.conts.get(id), d = w2.deps.get(id);
      if (c || d && d.s) {
        a.open = id;
        if (c && c.k === "loot") w2.snd("lootopen", c.x, c.y, c.z, 10);
        else w2.snd("open", p.x, p.y + 0.6, p.z, 8);
      }
      break;
    }
    case "hstash": {
      let c = [...w2.conts.values()].find((q) => q.k === "stash");
      if (!c) {
        const h = w2.m.hideout.stash;
        c = w2.addCont("stash", h.x, h.y, h.z, 0, 24, CRIME);
      }
      a.open = c.id;
      break;
    }
    case "bench":
    case "shop":
    case "trade":
    case "armory":
    case "board":
    case "desk":
    case "pc":
    case "text":
    case "klad":
      if (k === "klad" && arg2) {
        kladKlar(w2, a, arg2);
        break;
      }
      if (k === "pc" && (w2.deps.get(id)?.p ?? 0) < 0.4) {
        w2.toast(a, "Datorn saknar str\xF6m", "bad");
        break;
      }
      a.open = 0;
      w2.emit({ e: "ui", to: a.id, k: k === "desk" ? "board" : k, id, key: b?.key ?? "" });
      break;
    case "dep": {
      const d = w2.deps.get(id);
      if (d) {
        const till2 = !d.on;
        toggleDoor(w2, d, till2);
        if (d.on !== till2) w2.toast(a, "N\xE5gon st\xE5r i v\xE4gen", "bad");
      }
      break;
    }
    case "toggle": {
      const d = w2.deps.get(id);
      if (d) {
        d.on = !d.on;
        w2.mark("D", d.id);
        w2.snd("switch", d.x, d.y, d.z, 8);
      }
      break;
    }
    case "vakt": {
      const d = w2.deps.get(id);
      if (d) vaktLage(w2, a, d);
      break;
    }
    case "oppnare": {
      const d = w2.deps.get(id);
      if (d) oppnarLage(w2, a, d);
      break;
    }
    case "panik": {
      const d = w2.deps.get(id);
      if (d) panik(w2, a, d);
      break;
    }
    case "ner":
    case "upp": {
      const d = w2.deps.get(id);
      if (d?.s) (k === "ner" ? vapenTa : vapenHang)(w2, a, d, arg2);
      break;
    }
    case "sitt":
      if (a.sits) w2.res(a);
      else w2.sitt(a, id);
      break;
    case "bed":
      a.bed = id;
      w2.toast(a, "Du vaknar h\xE4r n\xE4sta g\xE5ng", "good");
      break;
    case "sow":
    case "harvest":
    case "feed":
    case "clone":
      plantAct(w2, a, k, id);
      break;
    case "seize": {
      const d = w2.deps.get(id);
      if (d) seize(w2, a, d);
      break;
    }
    case "leta": {
      const d = w2.deps.get(id);
      if (!d) break;
      if (d.k !== "lonn") {
        w2.toast(a, "Bara b\xF6cker", "info");
        break;
      }
      toggleDoor(w2, d, true);
      d.t = w2.t + 90;
      w2.toast(a, "En l\xF6nnd\xF6rr!", "good");
      break;
    }
    case "tunnel": {
      const d = w2.deps.get(id);
      if (d) gaNer(w2, a, d);
      break;
    }
    case "sok": {
      const d = w2.deps.get(id);
      if (d) hitta(w2, d, a);
      break;
    }
    case "riv": {
      const d = w2.deps.get(id);
      if (d) {
        removeDep(w2, id, true);
        w2.score(COP, 2, "Tunnel f\xF6rst\xF6rd");
      }
      break;
    }
    case "matta": {
      const m = w2.deps.get(id);
      if (!m) break;
      const d = [...w2.deps.values()].find((q) => q.k === "tunnel" && Math.abs(q.y - m.y) < 0.4 && dist2(q.x, q.z, m.x, m.z) < 1.4);
      if (d) hitta(w2, d, a);
      else w2.toast(a, "Bara golv", "info");
      break;
    }
    case "hgrab":
    case "hpick":
    case "hdrill":
      heistDone(w2, a, id, k);
      break;
    case "call":
      callExtract(w2, a, id);
      break;
    case "load":
      depositExtract(w2, a, id);
      break;
    case "evid":
      depositEvidence(w2, a);
      break;
    case "job":
      callDone(w2, a, id);
      break;
    case "fuel":
      if (w2.pay(a, 120)) {
        w2.giveOrDrop(a, "fuel", 10);
        w2.snd("pour", p.x, p.y, p.z, 10);
      }
      break;
    case "soda":
      if (a.team === COP ? w2.budget >= 40 && (w2.budget -= 40, true) : w2.pay(a, 40)) {
        w2.giveOrDrop(a, "energy", 1);
        w2.snd("vend", p.x, p.y, p.z, 12);
      }
      break;
    case "snack": {
      const s = SNACK[b?.key ?? ""];
      if (!s) break;
      if (a.food > 60) {
        w2.toast(a, "Du \xE4r redan m\xE4tt", "info");
        break;
      }
      if (a.team === COP ? w2.budget >= s.p && (w2.budget -= s.p, true) : w2.pay(a, s.p)) {
        a.hp = Math.min(100, a.hp + s.hp);
        a.food = Math.max(a.food, s.t);
        w2.snd("munch", p.x, p.y + 1.4, p.z, 8);
      }
      break;
    }
    case "beer":
      if (a.team === COP) {
        w2.toast(a, "Inte i tj\xE4nsten!", "bad");
        break;
      }
      if (w2.pay(a, 60)) {
        a.hp = Math.min(100, a.hp + 8);
        w2.emit({ e: "drunk", to: a.id });
        w2.snd("can", p.x, p.y, p.z, 8);
      }
      break;
  }
}
function plantAct(w2, a, k, id) {
  const d = w2.deps.get(Math.floor(id / 4)), i = id % 4;
  if (!d?.pl) return;
  const p = d.pl[i];
  if (k === "sow" && !p) {
    const h = held(a);
    let s = h?.k === "seed" ? a.sel : -1;
    if (s < 0) s = a.inv.findIndex((q2) => q2?.k === "seed");
    const q = a.inv[s];
    if (!q) return;
    const G2 = a.team === CRIME && w2.groddar > 0;
    if (G2 && w2.groddar-- === 4) w2.toast(a, "Startfr\xF6na \xE4r f\xF6rgrodda, s\xE5 f\xF6rsta sk\xF6rden g\xE5r fort", "good");
    d.pl[i] = { g: q.m ?? w2.gene(), gr: G2 ? GRODD : 0, w: 0.6, hp: 1, x: false, f: 0 };
    q.n--;
    if (q.n <= 0) a.inv[s] = null;
    w2.snd("plant", d.x, d.y, d.z, 10);
  } else if (k === "harvest") {
    const q = skorda(w2, d, i);
    if (q) {
      w2.giveOrDrop(a, "bud", q.bud);
      if (q.fro) w2.giveOrDrop(a, "seed", q.fro, void 0, q.g);
    }
  } else if (k === "feed" && p) {
    if (take(a.inv, "soil", 1)) {
      p.f = 200;
      w2.snd("plant", d.x, d.y, d.z, 10);
    }
  } else if (k === "clone" && p && p.gr > 0.5) {
    w2.giveOrDrop(a, "seed", 2, void 0, p.g);
    p.gr = 0.3;
    p.cut = true;
    w2.snd("harvest", d.x, d.y + 0.5, d.z, 14);
  }
  w2.mark("D", d.id);
}
var DEP_OK = { rig: ["gpu"], gen: ["fuel"], still: ["potato", "sugar", "moon"], dryer: ["bud", "weed"], packer: ["weed", "pack"], skord: ["seed", "bud"], trap: ["a12"], cupboard: ["wood", "stone", "metal", "tech"], vapen: HANGER, saljlucka: Object.keys(LUCKA_VAROR) };
function store(w2, a, id = a.open) {
  if (!id) return null;
  const c = w2.conts.get(id);
  if (c) {
    if (Math.hypot(c.x - a.mv.x, c.z - a.mv.z) > 4.4) return null;
    const car = c.ref ? w2.cars.get(c.ref) : null;
    if (car && Math.abs(carSpeed(car)) > 2) return null;
    return { s: c.s, ok: () => true, pos: c, id, c };
  }
  const d = w2.deps.get(id);
  if (d?.s && d.team === a.team) {
    if (Math.hypot(d.x - a.mv.x, d.z - a.mv.z) > 4.2) return null;
    const l = DEP_OK[d.k], L = d.k === "saljlucka";
    return { s: d.s, ok: (i, k) => (!L || i !== KASSA) && (!l || l.includes(k)), pos: d, id, d, ord: L ? LUCKA_PLATS : void 0 };
  }
  return null;
}
var own = (a) => (i, k) => fits(i, k, hasBag(a));
var fler = (S3, k) => S3.d?.k === "rig" && k === "gpu" ? Math.max(0, 4 - count(S3.s, "gpu")) : Infinity;
function command(w2, a, c, v) {
  const n3 = (i, d = 0) => {
    const q = Number(v[i]);
    return Number.isFinite(q) ? q : d;
  };
  const s = (i) => String(v[i] ?? "");
  const ok = a.st === OK;
  switch (c) {
    case "sel": {
      const i = n3(0, -1);
      if (i === a.sel || i < -1 || i >= BELT) break;
      a.sel = i;
      a.rel = 0;
      a.ads = 0;
      a.swing = 0;
      a.draw = GUNS[heldK(a)]?.draw ?? 0.22;
      if (a.act?.k === "heal") a.act = null;
      break;
    }
    case "use":
      startUse(w2, a, s(0), n3(1, -1));
      break;
    case "unuse":
      stopUse(a);
      break;
    case "close": {
      const d = store(w2, a)?.d;
      if (d && LAGER.has(d.k)) w2.mark("D", d.id);
      a.open = 0;
      break;
    }
    case "mv": {
      if (!ok) break;
      const [A, i, B2, j, m] = [n3(0), n3(1), n3(2), n3(3), n3(4)];
      const S3 = A || B2 ? store(w2, a) : null;
      const f = A ? S3 : { s: a.inv, ok: own(a) }, t = B2 ? S3 : { s: a.inv, ok: own(a) };
      if (!f || !t) break;
      if (!B2 && j >= XTRA && !hasBag(a)) break;
      if (!A && i === S_BAG && a.inv.slice(XTRA).some((q) => q)) {
        w2.toast(a, "T\xF6m v\xE4skan f\xF6rst", "bad");
        break;
      }
      const it = f.s[i];
      let hur = Math.floor(m);
      if (S3 && B2 && !A && it) {
        const r = fler(S3, it.k);
        if (r <= 0) {
          w2.toast(a, "Riggen har bara plats f\xF6r fyra kort", "bad");
          break;
        }
        if (r < (hur || it.n)) hur = r;
      }
      if (moveSlot(f.s, i, t.s, j, hur, f.ok, t.ok)) touch(w2, a, S3);
      break;
    }
    case "quick": {
      if (!ok) break;
      const S3 = store(w2, a), i = n3(1);
      if (n3(0)) {
        if (S3) {
          const it = S3.s[i];
          if (!it) break;
          const left = give(a, it.k, it.n, it.d, it.m);
          if (left) it.n = left;
          else S3.s[i] = null;
          if (left) w2.toast(a, "Ryggs\xE4cken \xE4r full", "bad");
          touch(w2, a, S3);
        }
      } else {
        const it = a.inv[i];
        if (!it) break;
        if (i === S_BAG && a.inv.slice(XTRA).some((q) => q)) break;
        if (S3) {
          const r = fler(S3, it.k);
          if (r < it.n) {
            if (r <= 0) w2.toast(a, "Riggen har bara plats f\xF6r fyra kort", "bad");
            else {
              it.n -= r - addTo(S3.s, it.k, r, it.d, it.m, S3.ord);
              touch(w2, a, S3);
            }
          } else if (S3.ok(0, it.k) && quick(a.inv, i, S3.s, S3.ord)) touch(w2, a, S3);
        } else {
          const ws = it.k.startsWith("vest") ? 30 : it.k === "mask" ? 31 : it.k === "bag" ? 32 : -1;
          if (ws >= 0 && i !== ws) {
            const o2 = a.inv[ws] ?? null;
            a.inv[ws] = it;
            a.inv[i] = o2;
          } else if (i < BELT || i >= 30) quick(a.inv, i, a.inv, range(6, 30));
          else quick(a.inv, i, a.inv, range(0, 6));
        }
      }
      break;
    }
    case "all": {
      const S3 = store(w2, a);
      if (!ok || !S3) break;
      S3.s.forEach((it, i) => {
        if (!it) return;
        const left = give(a, it.k, it.n, it.d, it.m);
        if (left) it.n = left;
        else S3.s[i] = null;
      });
      touch(w2, a, S3);
      break;
    }
    case "dump": {
      const S3 = store(w2, a);
      if (!ok || !S3) break;
      for (let i = 6; i < INV; i++) {
        const it = a.inv[i];
        if (!it || i === 30 || i === 31 || i === 32) continue;
        if (!S3.ok(0, it.k) || fler(S3, it.k) < it.n) continue;
        if (!S3.s.some((q) => q?.k === it.k) && S3.c?.k !== "trunk" && n3(0) !== 1) continue;
        quick(a.inv, i, S3.s, S3.ord);
      }
      touch(w2, a, S3);
      break;
    }
    case "drop": {
      if (!ok) break;
      const i = n3(0), it = a.inv[i];
      if (!it) break;
      if (i === S_BAG && a.inv.slice(XTRA).some((q) => q)) break;
      const m = n3(1) > 0 ? Math.min(it.n, Math.floor(n3(1))) : it.n;
      it.n -= m;
      if (it.n <= 0) a.inv[i] = null;
      w2.dropBag([mk(it.k, m, it.d, it.m)], a.mv.x + fwdX(a.yaw) * 0.8, a.mv.y, a.mv.z + fwdZ(a.yaw) * 0.8, a.team, it.k === "evid");
      w2.snd("drop", a.mv.x, a.mv.y, a.mv.z, 10);
      break;
    }
    case "craft":
      w2.craft(a, n3(0), n3(1, 1));
      break;
    case "uncraft":
      w2.cancelCraft(a, n3(0));
      break;
    case "place":
      placePiece(w2, a, s(0), n3(1), n3(2), n3(3), n3(4));
      break;
    case "up":
      upgradePiece(w2, a, n3(0), n3(1));
      break;
    case "fix":
      repair(w2, a, n3(0));
      break;
    case "raze":
      demolish(w2, a, n3(0));
      break;
    case "dep":
      placeDep(w2, a, n3(0), n3(1), n3(2), n3(3), n3(4));
      break;
    case "wire":
      cmdWire(w2, a, n3(0), n3(1));
      break;
    case "ror":
      cmdRor(w2, a, n3(0), n3(1));
      break;
    case "av": {
      const d = ok ? store(w2, a)?.d : void 0;
      if (d?.k === "saljlucka") luckaOm(w2, d, !d.on);
      else if (d && (DEPLOY[d.k].el || d.k === "kamin")) {
        d.on = !d.on;
        w2.mark("D", d.id);
        w2.snd("switch", d.x, d.y + 0.5, d.z, 10);
        if (d.k === "kamin") {
          if (!d.on) {
            d.t = 0;
            d.p = 0;
          }
        } else power(w2);
      }
      break;
    }
    case "text": {
      const d = w2.deps.get(n3(0));
      if (d && d.team === a.team && DEPLOY[d.k].use === "text" && dist2(d.x, d.z, a.mv.x, a.mv.z) < 5) {
        d.txt = s(1).replace(/[^\p{L}\p{N} !?.,&+*#-]/gu, "").slice(0, 14);
        w2.mark("D", d.id);
      }
      break;
    }
    case "buy":
      buy(w2, a, s(0), n3(1), n3(2, 1));
      break;
    case "sell":
      sellGoods(w2, a, s(0), n3(1));
      break;
    case "coin":
      buyCoins(w2, a, s(0), n3(1));
      break;
    case "bribe":
      bribe(w2, a);
      break;
    case "arm":
      armoryBuy(w2, a, n3(0));
      break;
    case "warrant":
      requestWarrant(w2, a, n3(0));
      break;
    case "exit":
      if (a.car && ok) w2.leaveCar(a);
      break;
    case "seat": {
      const c2 = w2.cars.get(a.car);
      if (c2) {
        const j = n3(0);
        if (j >= 0 && j < c2.seats.length && !c2.seats[j]) {
          c2.seats[a.seat] = 0;
          if (a.seat === 0) c2.engine = false;
          c2.seats[j] = a.id;
          a.seat = j;
          if (j === 0) {
            c2.engine = true;
          }
          w2.mark("V", c2.id);
        }
      }
      break;
    }
    case "siren": {
      const c2 = w2.cars.get(a.car);
      if (c2 && CARS[c2.k].cop && a.seat === 0) {
        c2.siren = !c2.siren;
        w2.mark("V", c2.id);
      }
      break;
    }
    case "lights": {
      const c2 = w2.cars.get(a.car);
      if (c2 && a.seat === 0) {
        c2.lights = !c2.lights;
        w2.mark("V", c2.id);
      } else {
        const q = a.dr ? w2.dron.get(a.dr) : null;
        if (q) q.lamp = !q.lamp;
        else a.lamp = !a.lamp;
      }
      break;
    }
    case "mask":
      if (ok && !a.hands && a.team === CRIME && w2.t - a.maskT > 0.8) toggleMask(w2, a);
      break;
    case "klad":
      kladStart(w2, a, v);
      break;
    case "hands":
      if (ok && !a.car) {
        a.hands = !a.hands;
        a.rel = 0;
        a.act = null;
      }
      break;
    case "emote":
      if (ok && !a.car && a.mv.gr) {
        a.emote = clamp(n3(0), 0, 12);
        a.emT = 8;
      }
      break;
    case "giveup":
      if (a.st === DOWN) w2.kill(a, w2.actors.get(a.lastHit) ?? null, "bleed");
      break;
    case "ping": {
      const x = n3(0), y = n3(1), z = n3(2);
      w2.emit({ e: "ping", tm: a.team, x, y, z, k: "mate", a: a.id });
      break;
    }
    case "jam":
      jamma(w2, a);
      break;
    case "dron":
      if (a.dr) slappDron(w2, a);
      break;
  }
}
var range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
function touch(w2, a, S3) {
  w2.emit({ e: "_inv", id: a.id });
  if (S3?.d) w2.mark("D", S3.d.id);
  if (S3?.c) {
    w2.mark("C", S3.c.id);
    if (S3.c.k === "bag" && nItems(S3.c.s) === 0) w2.dropCont(S3.c.id);
  }
  w2.snd("cloth", a.mv.x, a.mv.y + 1, a.mv.z, 5);
}
function buy(w2, a, shop, i, n3) {
  const S3 = SHOPS[shop], r = S3?.sells[i];
  if (!r || a.st !== OK || a.team !== CRIME) return;
  if (!nearShop(w2, a, shop)) return;
  n3 = clamp(Math.floor(n3), 1, 10);
  const vi = w2.m.villages.findIndex((v) => v.key === shop), rep = vi >= 0 ? w2.villages[vi].rep : 0;
  const pr = Math.round(r[2] * (1 - Math.min(0.15, rep * 0.015))) * n3;
  if (!w2.pay(a, pr)) return;
  const g = GUNS[r[0]];
  const left = give(a, r[0], r[1] * n3, g ? Math.ceil(g.mag / 2) : r[0] === "vest1" ? 50 : r[0] === "vest2" ? 100 : r[0] === "can" ? 0 : void 0, r[0] === "seed" ? w2.gene(0.36) : void 0);
  if (left) w2.dropBag([mk(r[0], left)], a.mv.x, a.mv.y, a.mv.z, a.team);
  w2.snd("cash", a.mv.x, a.mv.y + 1, a.mv.z, 12);
  w2.toast(a, `K\xF6pte ${ITEMS[r[0]].n.toLowerCase()} f\xF6r ${kr(pr)}`, "money");
}
function nearShop(w2, a, shop) {
  for (const b of w2.actors.values()) if ((b.kind === "buyer" || b.kind === "dealer") && (b.key === shop || b.key === "handel-" + shop) && dist2(b.mv.x, b.mv.z, a.mv.x, a.mv.z) < 5.5) return true;
  return false;
}
function bribe(w2, a) {
  if (!nearShop(w2, a, "skrot")) return;
  const b = w2.bases.filter((q) => q.state !== "raid" && q.ev > 0).sort((p, q) => q.ev - p.ev)[0];
  if (!b) {
    w2.toast(a, "Polisen har inga bevis att sopa undan", "info");
    return;
  }
  if (!w2.pay(a, 6e3)) return;
  b.ev = Math.max(0, b.ev - 30);
  if (b.ev < 60 && b.state === "ready") b.state = "none";
  w2.toast(a, 'Kontakten har "tappat bort" en p\xE4rm p\xE5 stationen', "crime");
}

// src/shared/sim/ror.ts
var avst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function kapa(w2, p, id) {
  const i = p.rr?.indexOf(id) ?? -1;
  if (i < 0) return;
  p.rr.splice(i, 1);
  p.rk?.splice(i, 1);
  p.rt?.splice(i, 1);
  w2.mark("D", p.id);
}
function rorBort(w2, d) {
  let n3 = d.rr?.length ?? 0;
  if (n3) {
    d.rr = [];
    d.rk = [];
    d.rt = [];
    w2.mark("D", d.id);
  }
  for (const o2 of w2.deps.values()) if (o2.rr?.includes(d.id)) {
    kapa(w2, o2, d.id);
    n3++;
  }
  return n3;
}
var inne = (w2, d) => {
  let n3 = 0;
  for (const o2 of w2.deps.values()) if (o2.rr?.includes(d.id)) n3++;
  return n3;
};
var lada2 = (d) => ROR[d.k]?.in === "*" && ROR[d.k].ut === "*";
function runt(w2, a, b) {
  if (!lada2(a) || !lada2(b)) return false;
  const sett = /* @__PURE__ */ new Set([a.id]), q = [a];
  while (q.length) for (const id of q.pop().rr ?? []) {
    if (id === b.id) return true;
    const o2 = w2.deps.get(id);
    if (o2 && !sett.has(id) && lada2(o2)) {
      sett.add(id);
      q.push(o2);
    }
  }
  return false;
}
function pumpKraft(P2, a, b) {
  let k = 0;
  for (const d of P2) if (d.k === "rorpump" && d.team === a.team && d.p > k && Math.min(avst(d, a), avst(d, b)) <= PUMP_R) k = d.p;
  return k;
}
function cmdRor(w2, a, i, j) {
  let p = w2.deps.get(i), q = w2.deps.get(j);
  if (heldK(a) !== "rortang" || a.st !== OK || !p || p.team !== a.team || !ROR[p.k] || avst(p, a.mv) > (q ? ROR_MAX + 9 : 12)) return;
  if (!q) {
    const n3 = rorBort(w2, p);
    if (n3) {
      w2.toast(a, n3 > 1 ? "R\xF6ren nedmonterade" : "R\xF6ret nedmonterat", "info");
      w2.snd("rorlos", p.x, p.y + 0.5, p.z, 12);
    }
    return;
  }
  if (p === q || q.team !== a.team || !ROR[q.k] || avst(q, a.mv) > 12) return;
  if (!rorVad(p.k, q.k)) {
    if (!rorVad(q.k, p.k)) {
      w2.toast(a, `${versal(rorNamn(p.k))} har inget att skicka till ${rorNamn(q.k)}`, "bad");
      return;
    }
    [p, q] = [q, p];
  }
  if (p.rr?.includes(q.id)) {
    kapa(w2, p, q.id);
    w2.toast(a, "R\xF6ret nedmonterat", "info");
    w2.snd("rorlos", q.x, q.y + 0.5, q.z, 12);
    return;
  }
  const bak = !!q.rr?.includes(p.id);
  let nej = "";
  if (avst(p, q) > ROR_MAX) nej = `R\xF6ret r\xE4cker bara ${ROR_MAX} meter`;
  else if ((p.rr?.length ?? 0) >= ROR_UT) nej = `H\xF6gst ${ROR_UT} r\xF6r ut ur samma sak`;
  else if (inne(w2, q) >= ROR_IN) nej = `H\xF6gst ${ROR_IN} r\xF6r in i samma sak`;
  if (!nej && bak) kapa(w2, q, p.id);
  if (!nej && runt(w2, q, p)) {
    nej = "D\xE5 \xE5ker varorna bara runt i en ring";
    if (bak) dra(w2, q, p);
  }
  if (nej) {
    w2.toast(a, nej, "bad");
    return;
  }
  dra(w2, p, q);
  w2.snd("rorsatt", q.x, q.y + 0.5, q.z, 16);
  w2.toast(a, `${versal(rorNamn(p.k))} skickar ${rorTxt(rorVad(p.k, q.k))} till ${rorNamn(q.k)}`, "good");
  if (!pumpKraft(w2.deps.values(), p, q)) w2.toast(a, "R\xF6ren beh\xF6ver en r\xF6rpump med str\xF6m i n\xE4rheten", "bad");
}
function dra(w2, p, q) {
  (p.rr ??= []).push(q.id);
  (p.rk ??= []).push("");
  (p.rt ??= []).push(0);
  w2.mark("D", p.id);
}
function bilVid(w2, d) {
  let b = null, bd = 3.4;
  for (const c of w2.cars.values()) {
    if (!c.cont || c.hp <= 0 || c.lock || c.team === COP || Math.abs(c.y - d.y) > 1.6 || c.vx * c.vx + c.vz * c.vz > 0.4) continue;
    const l = CARS[c.k].hl * 0.75, q = Math.hypot(c.x - fwdX(c.yaw) * l - d.x, c.z - fwdZ(c.yaw) * l - d.z);
    if (q < bd) {
      bd = q;
      b = c;
    }
  }
  return b;
}
var FRO_IN = 4;
var FRO_KVAR = 8;
function plats(q, T2, k, d, m) {
  const R3 = ROR[q.k], r = rum(R3.fack ? R3.fack.map((i) => T2[i] ?? null) : T2, k, d, m);
  if (R3.in === "*") return r;
  return Math.min(r, (q.k === "skord" ? FRO_IN : R3.full * stackOf(k)) - count(T2, k));
}
function fora(w2, d, q, kraft) {
  const S3 = d.s, vad = rorVad(d.k, q.k);
  if (!S3 || !vad || kraft <= 0) return "";
  const bil = q.k === "lastare" ? bilVid(w2, q) : null, C4 = bil ? w2.conts.get(bil.cont) : void 0, T2 = C4 ? C4.s : q.s;
  if (!T2) return "";
  const syskon = ROR[q.k].in === "*" ? d.rr.map((id) => w2.deps.get(id)).filter((o2) => !!o2?.s && !!ROR[o2.k]?.in && ROR[o2.k].in !== "*") : [];
  let b = -1, bf = 9, bn = 0;
  S3.forEach((s, i) => {
    if (!s || vad !== "*" && !vad.includes(s.k) || /* en låda får det som blir över när maskinerna har sagt sitt */
    syskon.some((o2) => ROR[o2.k].in.includes(s.k) && (o2.k !== "saljlucka" || plats(o2, o2.s, s.k, s.d, s.m) > 0))) return;
    const kvar = d.k === "skord" && s.k === "seed" ? count(S3, "seed") - FRO_KVAR : s.n, r = Math.min(kvar, plats(q, T2, s.k, s.d, s.m));
    if (r <= 0) return;
    const f = ROR[q.k].in === "*" ? 0 : count(T2, s.k) / stackOf(s.k);
    if (f < bf) {
      b = i;
      bf = f;
      bn = r;
    }
  });
  const it = S3[b];
  if (!it) return "";
  const k = it.k, n3 = Math.min(it.n, bn, Math.max(1, Math.floor(rorTakt(k) * kraft))), m = n3 - addTo(T2, k, n3, it.d, it.m, C4 ? void 0 : ROR[q.k].fack);
  if (m <= 0) return "";
  it.n -= m;
  if (it.n <= 0) S3[b] = null;
  w2.mark("D", d.id);
  if (C4) w2.mark("C", C4.id);
  else w2.mark("D", q.id);
  return k;
}
function rorpost(w2) {
  const P2 = [...w2.deps.values()].filter((d) => d.k === "rorpump" && d.p > 0), s = Math.floor(w2.t);
  for (const d of w2.deps.values()) {
    const R3 = d.rr;
    if (!R3?.length) continue;
    const K = d.rk ??= [], T2 = d.rt ??= [];
    let om = false;
    for (let n3 = 0; n3 < R3.length; n3++) {
      const i = (n3 + s) % R3.length, q = w2.deps.get(R3[i]), k = q ? fora(w2, d, q, pumpKraft(P2, d, q)) : "";
      if (k) {
        T2[i] = w2.t;
        if (K[i] !== k) {
          K[i] = k;
          om = true;
        }
      } else if (K[i] === void 0 || K[i] && w2.t - (T2[i] ?? 0) > 1.6) {
        K[i] = "";
        om = true;
      }
    }
    if (om) w2.mark("D", d.id);
  }
}
var SKORD_R = 2.5;
var KLIPP_T2 = 3;
var SA_T = 2;
var froVarde = (g) => {
  let n3 = 0;
  for (const c of g ?? "XXXXXX") n3 += c === "S" ? 1.2 : c === "G" ? 1 : c === "X" ? -1 : c === "T" ? -0.6 : 0.6;
  return n3;
};
function sparaFro(S3, g, n3) {
  const F = S3.map((s, i) => s?.k === "seed" ? i : -1).filter((i) => i >= 0);
  if (F.length >= 2 && !F.some((i) => S3[i].m === g)) {
    const i = F.reduce((a, b) => froVarde(S3[a].m) <= froVarde(S3[b].m) ? a : b), tom2 = S3.indexOf(null);
    if (!(F.length < 3 && tom2 >= 0 && count(S3, "seed") + n3 <= 6 && S3.some((s, k) => k !== tom2 && (!s || s.k === "bud" && s.n <= 60)))) {
      if (froVarde(S3[i].m) >= froVarde(g)) return;
      S3[i] = null;
    }
  }
  addTo(S3, "seed", n3, void 0, g);
}
function skorda(w2, d, i) {
  const p = d.pl?.[i];
  if (!p || p.gr < 1) return null;
  const o2 = { bud: plantYield(p), fro: w2.rng.chance(0.75) ? w2.rng.int(1, 2) : 0, g: p.g };
  d.pl[i] = null;
  w2.snd("harvest", d.x, d.y + 0.5, d.z, 14);
  w2.fx("leaves", d.x, d.y + 0.9, d.z, 30);
  w2.mark("D", d.id);
  return o2;
}
function skordar(w2, dt) {
  const A = [];
  for (const d of w2.deps.values()) if (d.k === "skord") A.push(d);
  if (!A.length) return;
  const tagna = new Set(A.map((d) => d.v ?? 0));
  for (const d of A) {
    const S3 = d.s;
    let v = d.v ?? 0;
    if (d.p <= 0) {
      if (v) {
        d.v = 0;
        w2.mark("D", d.id);
      }
      continue;
    }
    const vaxt = (n3) => ({ P: w2.deps.get(Math.floor((n3 - 1) / 4)), i: (n3 - 1) % 4 });
    if (v) {
      d.t -= dt * d.p;
      const { P: P2, i } = vaxt(v);
      if (P2?.pl && d.t > 0.01) continue;
      if (P2?.pl) {
        const q = skorda(w2, P2, i);
        if (q) {
          const over2 = addTo(S3, "bud", q.bud);
          if (over2) w2.dropBag([{ k: "bud", n: over2 }], P2.x, P2.y, P2.z, d.team);
          if (q.fro) sparaFro(S3, q.g, q.fro);
        } else if (!P2.pl[i]) {
          let j = -1;
          S3.forEach((s2, n3) => {
            if (s2?.k === "seed" && (j < 0 || froVarde(s2.m) > froVarde(S3[j].m))) j = n3;
          });
          const s = S3[j];
          if (s) {
            P2.pl[i] = { g: s.m ?? w2.gene(), gr: 0, w: 0.6, hp: 1, x: false, f: 0 };
            if (--s.n <= 0) S3[j] = null;
            w2.snd("plant", P2.x, P2.y, P2.z, 10);
            w2.mark("D", P2.id);
          }
        }
      }
      tagna.delete(v);
      d.v = v = 0;
      w2.mark("D", d.id);
    }
    const fro = count(S3, "seed") > 0, fullt = rum(S3, "bud") < 20;
    let b = 0, bs = 1e9, mogen = false;
    for (const P2 of w2.deps.values()) {
      if (!P2.pl || P2.team !== d.team || d.y - P2.y < 0.9 || d.y - P2.y > 4 || Math.hypot(P2.x - d.x, P2.z - d.z) > SKORD_R + 0.6) continue;
      for (let i = 0; i < 4; i++) {
        const p = P2.pl[i], [x, z] = plantPos(P2, i), l = Math.hypot(x - d.x, z - d.z), n3 = P2.id * 4 + i + 1;
        if (l > SKORD_R || tagna.has(n3) || (p ? p.gr < 1 : !fro)) continue;
        if (p) mogen = true;
        if (p && fullt) continue;
        const s = l + (p ? 0 : 10);
        if (s < bs && w2.col.los(d.x, d.y - 0.55, d.z, x, d.y - 0.55, z, F_MOVE, P2.id)) {
          bs = s;
          b = n3;
        }
      }
    }
    if (mogen && fullt) w2.saga("armfull" + d.team, 90, d.team, "Sk\xF6rdearmen \xE4r full. T\xF6m den eller dra ett r\xF6r till torkst\xE4llningen.", "bad");
    if (b) {
      const { P: P2, i } = vaxt(b);
      d.v = b;
      tagna.add(b);
      d.t = P2.pl[i] ? KLIPP_T2 : SA_T;
      w2.snd("arm", d.x, d.y - 0.5, d.z, 9);
      w2.mark("D", d.id);
    }
  }
}
var OPPNARE = ["\xD6ppnar n\xE4r n\xE5gon i laget kommer", "\xD6ppen s\xE5 l\xE4nge den f\xE5r str\xF6m"];
var dorrVid = (w2, d) => {
  for (const o2 of w2.deps.values()) if (o2.pid === d.pid && DEPLOY[o2.k].use === "door") return o2;
  return null;
};
function kommer(w2, d, D7) {
  const port = DEPLOY[D7.k].w > 2;
  for (const a of w2.actors.values()) {
    if (a.kind !== "pl" || a.team !== d.team || a.st !== OK || a.gone || a.mv.tn || Math.abs(a.mv.y - D7.y) > 1.6) continue;
    const c = a.car ? w2.cars.get(a.car) : void 0, q = c ?? a.mv;
    if (c && !port) continue;
    const dx = D7.x - q.x, dz = D7.z - q.z, l = Math.hypot(dx, dz) || 0.01, mot2 = (q.vx * dx + q.vz * dz) / l;
    if (D7.on && l < (c ? 5 : port ? 1.8 : 1.3)) return true;
    if (l < (c ? 13 : port ? 3.6 : 2.4) && mot2 > 0.6) return true;
  }
  return false;
}
function dorrar(w2, dt) {
  for (const d of w2.deps.values()) {
    if (d.k !== "dorrm") continue;
    const D7 = dorrVid(w2, d);
    if (!D7) {
      d.opp = false;
      continue;
    }
    d.t = d.p > 0.4 && (d.v === 1 || kommer(w2, d, D7)) ? d.v === 1 ? 0.3 : 0.9 : Math.max(0, d.t - dt);
    if (d.t > 0) {
      if (!D7.on) {
        toggleDoor(w2, D7, true);
        w2.snd("servo", d.x, d.y, d.z, 10);
      }
      D7.t = w2.t + 1.2;
      d.opp = true;
    } else if (d.opp) {
      if (!D7.on) {
        d.opp = false;
        continue;
      }
      let mitt = false;
      for (const a of w2.actors.values()) if (!a.gone && !a.car && Math.abs(a.mv.y - D7.y) < 1.6 && Math.hypot(a.mv.x - D7.x, a.mv.z - D7.z) < 0.85) {
        mitt = true;
        break;
      }
      if (mitt) {
        D7.t = w2.t + 1.2;
        continue;
      }
      toggleDoor(w2, D7, false);
      d.opp = D7.on;
      if (!D7.on) w2.snd("servo", d.x, d.y, d.z, 10);
    }
  }
}
function oppnarLage(w2, a, d) {
  d.v = d.v ? 0 : 1;
  d.t = 0;
  w2.mark("D", d.id);
  w2.snd("switch", d.x, d.y, d.z, 8);
  w2.toast(a, OPPNARE[d.v], "info");
}

// src/shared/sim/base.ts
var buildCtx = (w2) => ({ m: w2.m, col: w2.col, get pieces() {
  return w2.pieces.values();
}, get deps() {
  return w2.deps.values();
} });
var ctx = buildCtx;
var raiding = (w2, x, z, m = 14) => w2.bases.some((b) => b.state === "raid" && dist2(b.x, b.z, x, z) < b.r + m);
var raidOn = (w2, d) => DEPLOY[d.k].link ? raiding(w2, d.x, d.z, 28) || !w2.bases.some((b) => dist2(b.x, b.z, d.x, d.z) < b.r + 28) : raiding(w2, d.x, d.z);
var dRef = (d) => ({ x: d.x, y: d.y, z: d.z });
function addPiece(w2, team, k, x, y, z, yaw, g, h) {
  const p = { id: w2.id(), k, x, y, z, yaw, g, hp: pieceHp(k, g), st: 1, b: 0, h, team, hurt: -99 };
  if (isRoof(k)) p.h = roofMask(p, w2.pieces.values());
  w2.pieces.set(p.id, p);
  const s = pieceShapes(p);
  for (const q of s) w2.col.add(q);
  w2.shp.set(p.id, s);
  w2.grid.dirty(x, z, 3);
  w2.mark("P", p.id);
  w2.stabDirty = w2.baseDirty = true;
  gables(w2, x, y, z);
  return p;
}
function gables(w2, x, y, z) {
  for (const p of w2.pieces.values()) {
    if (!isRoof(p.k) || Math.abs(p.y - y) > 0.3 || Math.abs(p.x - x) > 3.6 || Math.abs(p.z - z) > 3.6) continue;
    const m = roofMask(p, w2.pieces.values());
    if (m === p.h) continue;
    p.h = m;
    for (const s of w2.shp.get(p.id) ?? []) w2.col.remove(s);
    const q = pieceShapes(p);
    for (const s of q) w2.col.add(s);
    w2.shp.set(p.id, q);
    w2.mark("P", p.id);
  }
}
function removePiece(w2, id, fx = true) {
  const p = w2.pieces.get(id);
  if (!p) return;
  for (const s of w2.shp.get(id) ?? []) w2.col.remove(s);
  w2.shp.delete(id);
  w2.pieces.delete(id);
  w2.grid.dirty(p.x, p.z, 3);
  w2.mark("P", id);
  w2.stabDirty = w2.baseDirty = true;
  gables(w2, p.x, p.y, p.z);
  if (fx) {
    w2.fx("break", p.x, p.y + 1.2, p.z, 90, { m: GRADES[p.g].mat, pk: p.k, yaw: p.yaw });
    w2.snd("break_" + GRADES[p.g].mat, p.x, p.y + 1, p.z, 80);
  }
  for (const d of [...w2.deps.values()]) if (d.pid === id) removeDep(w2, d.id, true);
}
function placePiece(w2, a, k, x, y, z, yaw) {
  if (!PIECES[k] || a.st !== OK || heldK(a) !== "plan" || a.team !== CRIME || a.mv.tn) return false;
  const e = w2.eye(a);
  if (Math.hypot(e.x - x, e.y - y - 1, e.z - z) > 10) return false;
  const s = verifySpot(k, ctx(w2), { x, y, z, yaw });
  if (!s.ok) {
    w2.toast(a, s.why ?? "G\xE5r inte att bygga h\xE4r", "bad");
    return false;
  }
  for (const b of w2.actors.values()) if (!b.gone && b.st !== DEAD && b.st !== JAIL && !isFloor(k) && !isRoof(k) && Math.abs(b.mv.y - s.y) < 2.4) {
    const t = pieceShapes({ id: 0, k, x: s.x, y: s.y, z: s.z, yaw: s.yaw, g: 0, hp: 1, st: 1, b: 0, h: s.h });
    if (t.some((q) => q.y1 > b.mv.y + 0.6 && q.y0 < b.mv.y + 1.6 && q.slope === 0 && w2.col.overlapXZ(q, b.mv.x, b.mv.z, 0.25))) {
      w2.toast(a, "N\xE5gon st\xE5r i v\xE4gen", "bad");
      return false;
    }
  }
  if (!pay(a.inv, pieceCost(k, 0))) {
    w2.toast(a, `Beh\xF6ver ${pieceCost(k, 0).wood} tr\xE4`, "bad");
    return false;
  }
  addPiece(w2, a.team, k, s.x, s.y, s.z, s.yaw, 0, s.h);
  a.stats.built++;
  w2.snd("place_wood", s.x, s.y + 1, s.z, 35);
  w2.fx("dust", s.x, s.y + 0.2, s.z, 40);
  return true;
}
function upgradePiece(w2, a, id, g) {
  const p = w2.pieces.get(id);
  if (!p || a.st !== OK || heldK(a) !== "hammer" || p.team !== a.team || !near2(w2, a, p.x, p.y + 1, p.z, 7.5) || g <= p.g || g > 4) return false;
  if (w2.t - p.hurt < 8) {
    w2.toast(a, "Nyligen skadad, v\xE4nta lite", "bad");
    return false;
  }
  const c = pieceCost(p.k, g);
  if (!pay(a.inv, c)) {
    w2.toast(a, "Beh\xF6ver " + costTxt(c), "bad");
    return false;
  }
  p.g = g;
  p.hp = pieceHp(p.k, g);
  const mt = GRADES[g].mat;
  for (const s of w2.shp.get(id) ?? []) s.mat = mt;
  w2.mark("P", id);
  w2.snd("place_" + mt, p.x, p.y + 1, p.z, 45);
  w2.fx("upgrade", p.x, p.y + 1.4, p.z, 50, { m: mt, pk: p.k, yaw: p.yaw });
  return true;
}
var costTxt = (c) => Object.entries(c).map(([k, n3]) => `${n3} ${(ITEMS[k]?.n ?? k).toLowerCase()}`).join(" + ");
function repair(w2, a, id) {
  const p = w2.pieces.get(id), d = w2.deps.get(id);
  if (heldK(a) !== "hammer" || a.st !== OK) return false;
  if (p && p.team === a.team) {
    const m = pieceHp(p.k, p.g);
    if (p.hp >= m || w2.t - p.hurt < 8) return false;
    const c = Object.fromEntries(Object.entries(pieceCost(p.k, p.g)).map(([k, n3]) => [k, Math.max(1, Math.ceil(n3 * 0.2))]));
    if (!pay(a.inv, c)) {
      w2.toast(a, "Beh\xF6ver " + costTxt(c), "bad");
      return false;
    }
    p.hp = Math.min(m, p.hp + m * 0.34);
    w2.mark("P", id);
    w2.snd("place_" + GRADES[p.g].mat, p.x, p.y + 1, p.z, 30);
    return true;
  }
  if (d && d.team === a.team) {
    const m = DEPLOY[d.k].hp;
    if (d.hp >= m || w2.t - d.hurt < 8) return false;
    if (!pay(a.inv, { metal: 10 })) return false;
    d.hp = Math.min(m, d.hp + m * 0.34);
    w2.mark("D", id);
    w2.snd("place_metal", d.x, d.y + 0.5, d.z, 30);
    return true;
  }
  return false;
}
function demolish(w2, a, id) {
  if (heldK(a) !== "hammer" || a.st !== OK) return false;
  const p = w2.pieces.get(id), d = w2.deps.get(id);
  if (p && p.team === a.team && near2(w2, a, p.x, p.y + 1, p.z, 7.5)) {
    if (w2.t - p.hurt < 15) {
      w2.toast(a, "Huset \xE4r under attack", "bad");
      return false;
    }
    for (const [k, n3] of Object.entries(pieceCost(p.k, p.g))) w2.giveOrDrop(a, k, Math.floor(n3 * 0.6));
    removePiece(w2, id);
    return true;
  }
  if (d && d.team === a.team && near2(w2, a, d.x, d.y, d.z, 6)) {
    if (w2.t - d.hurt < 15) return false;
    if (d.s && nItems(d.s)) {
      w2.toast(a, "T\xF6m den f\xF6rst", "bad");
      return false;
    }
    if (d.pl?.some((q) => q)) {
      w2.toast(a, "Sk\xF6rda eller riv plantorna f\xF6rst", "bad");
      return false;
    }
    removeDep(w2, id, false);
    w2.giveOrDrop(a, d.k, 1);
    return true;
  }
  return false;
}
var near2 = (w2, a, x, y, z, r) => {
  const e = w2.eye(a);
  return Math.hypot(e.x - x, e.y - y, e.z - z) < r;
};
var PM = [2, 1, 0.12, 0.04, 0.01];
var stiff = (k) => {
  const f = DEPLOY[k];
  return f.use === "door" || k === "safebox" || f.mat === "metal" || f.mat === "stone";
};
var bite = (w2, id) => {
  const p = w2.pieces.get(id), k = w2.deps.get(id)?.k;
  return p ? PM[p.g] : !k ? 1 : k === "door1" || k === "grind1" ? 1.6 : stiff(k) ? 0.12 : 1.5;
};
function hurtPiece(w2, id, dmg, how, by, tool2 = "") {
  const p = w2.pieces.get(id);
  if (!p) return;
  if (by && by.team === COP && p.team === CRIME && !raiding(w2, p.x, p.z)) {
    if (w2.t - by.fx > 4) {
      by.fx = w2.t;
      w2.toast(by, "Ni beh\xF6ver en husrannsakan f\xF6r att bryta er in h\xE4r", "cop");
    }
    return;
  }
  if (how === "bullet") dmg *= [1, 0.7, 0.25, 0.12, 0.05][p.g];
  else if (how === "melee") dmg *= bite(w2, id) * (tool2 === "axe" && p.g < 2 ? 2.2 : tool2 === "pick" && p.g >= 2 ? 3 : 1);
  else if (how === "ram") dmg *= [3, 1.6, 0.8, 0.5, 0.3][p.g];
  else if (how === "fire") dmg *= [3, 1, 0, 0, 0][p.g];
  if (dmg <= 0) return;
  p.hp -= dmg;
  p.hurt = w2.t;
  w2.mark("P", id);
  if (p.hp <= 0) removePiece(w2, id);
}
var nyDep = (k) => {
  const f = DEPLOY[k];
  return { id: 0, k, x: 0, y: 0, z: 0, yaw: 0, hp: f.hp, team: 0, own: 0, on: f.use !== "door" && f.use !== "tunnel", s: f.store ? Array.from({ length: f.store }, () => null) : null, pl: k === "planter" ? [null, null, null, null] : null, wtr: k === "tank" ? 80 : 0, p: k === "saljlucka" ? 1 : 0, t: 0, cn: [], net: 0, heat: 20, coin: 0, chg: 0, code: 0, hurt: -99, dose: 0 };
};
var nyBas = () => ({ id: 0, x: 0, y: 0, z: 0, r: 3, ev: 0, hot: 0, smell: 0, pow: 0, state: "none", t: 0, seized: 0, scan: 0, ox: 30, oz: 0, imm: 0, born: 0, src: {} });
function addDep(w2, team, k, x, y, z, yaw, own3, pid) {
  const def = DEPLOY[k];
  const d = { ...nyDep(k), id: w2.id(), x, y, z, yaw, team, own: own3, pid };
  w2.deps.set(d.id, d);
  syncShape(w2, d);
  if (def.el) autoWire(w2, d);
  w2.mark("D", d.id);
  w2.baseDirty = true;
  return d;
}
function syncShape(w2, d) {
  for (const s2 of w2.shp.get(d.id) ?? []) w2.col.remove(s2);
  w2.shp.delete(d.id);
  const s = depShapes(d);
  if (s.length) w2.shp.set(d.id, s.map((q) => w2.col.add(q)));
  w2.grid.dirty(d.x, d.z, DEPLOY[d.k].link ? 3.5 : 2.5);
}
function luckaOm(w2, d, on) {
  if (d.on === on) return;
  d.on = on;
  d.p = on ? 1 : 0;
  syncShape(w2, d);
  w2.mark("D", d.id);
  w2.snd(on ? "rullupp" : "rullner", d.x, d.y + 0.6, d.z, 26);
}
function toggleDoor(w2, d, open) {
  if (d.on === open) return;
  const wide = DEPLOY[d.k].w > 2;
  if (!open && (wide ? inWay(w2, d) : DEPLOY[d.k].at === "lucka" && iHalet(w2, d))) {
    d.t = w2.t + 1.5;
    return;
  }
  d.on = open;
  syncShape(w2, d);
  d.t = w2.t + (wide ? 8 : 6);
  w2.mark("D", d.id);
  w2.snd(SOUND[d.k] ?? "doorsteel", d.x, d.y + 1, d.z, wide ? 38 : 24);
}
var SOUND = { gdoor: "garage", door1: "doorwood", grind1: "grindtra", grind2: "grindstal", lonn: "lonndorr", lucka1: "luckatra", lucka2: "luckastal" };
var iHalet = (w2, d) => {
  const q = depShapes({ ...d, on: false })[0];
  for (const a of w2.actors.values()) if (!a.gone && !a.car && a.mv.y < d.y + 0.05 && a.mv.y + 1.75 > d.y && w2.col.overlapXZ(q, a.mv.x, a.mv.z, 0.28)) return true;
  return false;
};
var inWay = (w2, d) => {
  const q = depShapes({ ...d, on: false }).at(-1);
  return !!q && [...w2.cars.values()].some((c) => {
    const D7 = CARS[c.k];
    if (dist2(c.x, c.z, d.x, d.z) > 6 || Math.abs(c.y - d.y) > 2) return false;
    const fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
    return [-1, -0.5, 0, 0.5, 1].some((t) => w2.col.overlapXZ(q, c.x + fx * D7.hl * t, c.z + fz * D7.hl * t, D7.hw * 0.8));
  });
};
function honk(w2, a, x, z) {
  let b = null, bd = 15;
  for (const d of w2.deps.values()) {
    if (d.team !== a.team || d.on || !gate(d)) continue;
    const l = dist2(d.x, d.z, x, z);
    if (l < bd) {
      bd = l;
      b = d;
    }
  }
  if (b) toggleDoor(w2, b, true);
}
var gate = (d) => DEPLOY[d.k].use === "door" && DEPLOY[d.k].w > 2;
function removeDep(w2, id, drop) {
  const d = w2.deps.get(id);
  if (!d) return;
  w2.deps.delete(id);
  for (const s of w2.shp.get(id) ?? []) w2.col.remove(s);
  w2.shp.delete(id);
  w2.grid.dirty(d.x, d.z, DEPLOY[d.k].link ? 3.5 : 2.5);
  if (d.k === "tunnel") rasa(w2, d);
  rorBort(w2, d);
  for (const c of d.cn) {
    const o2 = w2.deps.get(c);
    if (o2) {
      o2.cn = o2.cn.filter((q) => q !== id);
      w2.mark("D", c);
    }
  }
  if (drop && d.s) w2.dropBag(d.s, d.x, d.y + 0.3, d.z, d.team);
  if (drop) {
    const f = DEPLOY[d.k];
    w2.fx("break", d.x, d.y + (f.link ? 0 : 0.4), d.z, f.link ? 100 : 70, { m: f.mat ?? "wood", pk: f.link ? "mur" : "dep", yaw: d.yaw });
    w2.snd("break_" + (f.mat === "metal" || f.mat === "stone" ? f.mat : "wood"), d.x, d.y, d.z, f.link ? 90 : 50);
  }
  for (const a of w2.actors.values()) {
    if (a.open === id) a.open = 0;
    if (a.bed === id) {
      a.bed = 0;
      if (drop) w2.toast(a, "Din s\xE4ng \xE4r f\xF6rst\xF6rd", "bad");
    }
  }
  w2.mark("D", id);
  w2.baseDirty = true;
}
function hurtDep(w2, id, dmg, how, by) {
  const d = w2.deps.get(id);
  if (!d) return;
  const def = DEPLOY[d.k];
  if (by && by.team === COP && d.team === CRIME && !raidOn(w2, d)) {
    if (w2.t - by.fx > 4) {
      by.fx = w2.t;
      w2.toast(by, "Ni beh\xF6ver en husrannsakan f\xF6rst", "cop");
    }
    return;
  }
  if (by && by.team === d.team && how === "bullet" && def.mat !== "glass") return;
  if (how === "bullet") dmg *= stiff(d.k) ? 0.3 : 0.8;
  else if (how === "melee") dmg *= bite(w2, id);
  else if (how === "ram") dmg *= def.use === "door" ? 1.15 : 1;
  else if (how === "fire") dmg *= def.mat === "wood" || def.mat === "cloth" ? 1 : 0.1;
  d.hp -= dmg;
  d.hurt = w2.t;
  w2.mark("D", id);
  if (d.hp <= 0) {
    if (def.mat === "glass") {
      w2.fx("glass", d.x, d.y + def.h / 2, d.z, 60, { hw: def.w / 2 - 0.05, hh: def.h / 2 - 0.05, yaw: d.yaw });
      w2.snd("glass", d.x, d.y, d.z, 45);
      removeDep(w2, id, false);
      return;
    }
    if (d.k === "gen" || d.k === "still") w2.fx("sparks", d.x, d.y + 0.5, d.z, 60);
    removeDep(w2, id, true);
  }
}
function placeDep(w2, a, slot, x, y, z, yaw) {
  const it = a.inv[slot];
  if (!it || a.st !== OK) return false;
  const def = DEPLOY[it.k];
  if (!def) return false;
  if (a.mv.tn) {
    w2.toast(a, "H\xE4r nere g\xE5r det inte att st\xE4lla n\xE5got", "bad");
    return false;
  }
  if (a.team === COP && !def.cop) {
    w2.toast(a, "Det h\xE4r \xE4r inte tj\xE4nsteutrustning", "bad");
    return false;
  }
  const e = w2.eye(a);
  if (def.link) return placeLink(w2, a, slot, x, z, yaw);
  const ty = def.at === "door" || def.at === "garage" ? y + 1.1 : def.at === "win" ? y + 0.55 : y;
  const l = Math.hypot(x - e.x, ty - e.y, z - e.z);
  if (l > 6.5) return false;
  const s = findDepSpot(it.k, ctx(w2), e.x, e.y, e.z, (x - e.x) / l, (ty - e.y) / l, (z - e.z) / l, 0, 6.6, yaw);
  if (!s) return false;
  if (s.ok && Math.hypot(s.x - x, s.z - z) > 0.6) {
    s.ok = false;
    s.why = "N\xE5got \xE4r i v\xE4gen";
  }
  if (s.ok && it.k === "cupboard" && [...w2.deps.values()].some((d2) => d2.k === "cupboard" && d2.team === a.team && dist2(d2.x, d2.z, s.x, s.z) < 22)) {
    s.ok = false;
    s.why = "Ni har redan ett byggsk\xE5p h\xE4r";
  }
  if (s.ok) for (const d2 of w2.deps.values()) {
    const q = DEPLOY[d2.k];
    if (q.solid || q.at !== def.at || def.at === "door") continue;
    if (Math.abs(d2.y - s.y) < 0.3 && Math.abs(d2.x - s.x) < (q.w + def.w) * 0.4 && Math.abs(d2.z - s.z) < (q.w + def.w) * 0.4 && d2.k !== "rug" && it.k !== "rug" && d2.k !== "spikes") {
      s.ok = false;
      s.why = "N\xE5got sitter redan d\xE4r";
      break;
    }
  }
  if (!s.ok) {
    w2.toast(a, s.why ?? "G\xE5r inte att st\xE4lla h\xE4r", "bad");
    return false;
  }
  const d = addDep(w2, a.team, it.k, s.x, s.y, s.z, s.yaw, a.id, s.pid);
  if (it.d) {
    if (d.k === "tank") d.wtr = it.d;
  }
  it.n--;
  if (it.n <= 0) a.inv[slot] = null;
  w2.snd("place_" + (def.mat === "metal" ? "metal" : "wood"), s.x, s.y, s.z, 25);
  if (d.k === "bedroll" || d.k === "bed2") {
    a.bed = d.id;
    w2.toast(a, "Du vaknar h\xE4r n\xE4sta g\xE5ng", "good");
  }
  if (d.k === "poster" || d.k === "rug") d.v = w2.rng.int(0, 7);
  if (d.k === "tunnel") knyt(w2, d, a);
  return true;
}
function placeLink(w2, a, slot, x, z, yaw) {
  const it = a.inv[slot], def = DEPLOY[it.k];
  if (dist2(a.mv.x, a.mv.z, x, z) > 8.5) return false;
  const s = checkLink(it.k, ctx(w2), x, z, yaw);
  const t = depShapes({ id: 0, k: it.k, x, y: s.y, z, yaw, hp: 1, team: a.team, own: 0, on: false });
  if (s.ok) {
    for (const b of w2.actors.values()) if (!b.gone && b.st !== DEAD && b.st !== JAIL && Math.abs(b.mv.y - s.y) < 2.4 && t.some((q) => w2.col.overlapXZ(q, b.mv.x, b.mv.z, 0.25))) {
      s.ok = false;
      s.why = "N\xE5gon st\xE5r i v\xE4gen";
      break;
    }
  }
  if (!s.ok) {
    w2.toast(a, s.why ?? "G\xE5r inte att st\xE4lla h\xE4r", "bad");
    return false;
  }
  addDep(w2, a.team, it.k, x, s.y, z, yaw, a.id);
  it.n--;
  if (it.n <= 0) a.inv[slot] = null;
  a.stats.built++;
  const m = def.mat === "metal" || def.mat === "stone" ? def.mat : "wood";
  w2.snd("place_" + m, x, s.y + 1, z, 40);
  w2.fx("dust", x, s.y + 0.2, z, 40);
  return true;
}
var WIRE_MAX = 14;
function autoWire(w2, d) {
  let b = null, bd = 7;
  for (const o2 of w2.deps.values()) {
    if (o2 === d || o2.team !== d.team || !DEPLOY[o2.k].el) continue;
    const q = Math.hypot(o2.x - d.x, o2.y - d.y, o2.z - d.z) - (DEPLOY[o2.k].pw > 0 || o2.net ? 1.2 : 0);
    if (q < bd) {
      bd = q;
      b = o2;
    }
  }
  if (b) link(w2, d, b);
}
function link(w2, a, b) {
  if (!a.cn.includes(b.id)) a.cn.push(b.id);
  if (!b.cn.includes(a.id)) b.cn.push(a.id);
  w2.mark("D", a.id);
  w2.mark("D", b.id);
}
function cmdWire(w2, a, i, j) {
  const p = w2.deps.get(i), q = w2.deps.get(j);
  if (heldK(a) !== "wire" || !p || a.st !== OK) return;
  if (!q) {
    for (const c of p.cn) {
      const o2 = w2.deps.get(c);
      if (o2) {
        o2.cn = o2.cn.filter((r) => r !== p.id);
        w2.mark("D", o2.id);
      }
    }
    p.cn = [];
    w2.mark("D", p.id);
    w2.toast(a, "Kablarna klippta", "info");
    return;
  }
  if (p === q || p.team !== a.team || q.team !== a.team || !DEPLOY[p.k].el || !DEPLOY[q.k].el) return;
  if (p.cn.includes(q.id)) {
    p.cn = p.cn.filter((r) => r !== q.id);
    q.cn = q.cn.filter((r) => r !== p.id);
    w2.mark("D", p.id);
    w2.mark("D", q.id);
    w2.snd("snip", q.x, q.y, q.z, 10);
    return;
  }
  if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > WIRE_MAX) {
    w2.toast(a, `Kabeln r\xE4cker bara ${WIRE_MAX} meter`, "bad");
    return;
  }
  link(w2, p, q);
  w2.snd("plug", q.x, q.y, q.z, 12);
}
var gpus = (d) => count(d.s, "gpu");
var draw = (d) => {
  const q = DEPLOY[d.k];
  if (!q.pw || q.pw > 0 || !d.on) return 0;
  if (d.k === "rig") {
    const g = gpus(d);
    return g ? 1 + 3 * g : 0;
  }
  if (d.k === "packer") return count(d.s, "weed") ? 2 : 0;
  if (d.k === "still") return d.t > 0 || count(d.s, "potato") >= 10 ? 3 : 0;
  return -q.pw;
};
var bruten = (d) => d.k === "switch" && !d.on || d.k === "sensor" && d.p < 0.5;
function power(w2) {
  let id = 0;
  const seen = /* @__PURE__ */ new Set();
  const sun = w2.sun(), sleep = (d) => d.k === "flood" && sun > 0.35;
  w2.nets.clear();
  for (const s of w2.deps.values()) {
    if (seen.has(s.id) || !DEPLOY[s.k].el) continue;
    id++;
    const q = [s], g = [];
    seen.add(s.id);
    while (q.length) {
      const d = q.pop();
      g.push(d);
      if (bruten(d)) continue;
      for (const c of d.cn) {
        const o2 = w2.deps.get(c);
        if (o2 && !seen.has(o2.id) && !bruten(o2)) {
          seen.add(o2.id);
          q.push(o2);
        }
      }
    }
    let sup = 0, dem = 0;
    const gens = [], bats = [];
    for (const d of g) {
      d.net = id;
      if (!sleep(d)) dem += draw(d);
      if (d.k === "solar") {
        d.p = clamp(sun * 1.05, 0, 1);
        sup += 6 * d.p;
      } else if (d.k === "tap") {
        d.p = d.on ? 1 : 0;
        sup += d.on ? 26 : 0;
      } else if (d.k === "gen") gens.push(d);
      else if (d.k === "battery") bats.push(d);
    }
    for (const e of gens) {
      const need = dem > sup + 0.01 || bats.some((b) => b.chg < 0.98);
      const run = !!e.on && need && (e.t > 0 || count(e.s, "fuel") > 0);
      const was = e.p;
      if (run) {
        if (e.t <= 0) {
          take(e.s, "fuel", 1);
          e.t = 9;
        }
        e.t -= 0.55 + 0.45 * clamp((dem - sup) / 16, 0, 1);
        sup += 16;
        e.p = 1;
      } else e.p = 0;
      if (was !== e.p) w2.mark("D", e.id);
    }
    let extra = sup - dem;
    for (const b of bats) {
      const old = Math.round(b.chg * 10);
      if (extra > 0) {
        const c = Math.min(extra, 14, (1 - b.chg) * 900);
        b.chg = Math.min(1, b.chg + c / 900);
        extra -= c;
      } else if (extra < 0 && b.chg > 0) {
        const c = Math.min(-extra, 14, b.chg * 900);
        b.chg -= c / 900;
        extra += c;
        sup += c;
      }
      b.p = b.chg > 0.01 ? 1 : 0;
      if (Math.round(b.chg * 10) !== old) w2.mark("D", b.id);
    }
    const r = dem > 0 ? clamp(sup / dem, 0, 1) : sup > 0 ? 1 : 0, p = r > 0.985 ? 1 : r < 0.45 ? 0 : r;
    for (const d of g) {
      const def = DEPLOY[d.k];
      if ((def.pw ?? 0) >= 0 && d.k !== "switch") continue;
      const n3 = d.on && !sleep(d) ? p : 0;
      if (Math.abs(n3 - d.p) > 0.04 || n3 === 0 !== (d.p === 0) || n3 === 1 !== (d.p === 1)) {
        d.p = n3;
        w2.mark("D", d.id);
      }
    }
    w2.nets.set(id, { id, sup, dem, bat: bats.reduce((q2, b) => q2 + b.chg, 0), cap: bats.length, n: g.length });
  }
}
var gn = (p, c) => {
  let n3 = 0;
  for (const q of p.g) if (q === c) n3++;
  return n3;
};
var plantYield = (p) => Math.max(3, Math.round((10 + gn(p, "S") * 2.2 - gn(p, "X") * 0.8) * (0.55 + 0.45 * p.hp) * (p.f > 0 ? 1.18 : 1)));
function outdoors(w2, x, y, z) {
  return w2.col.ceiling(x, z, 0.2, y + 0.4) > 1e8;
}
var VAXT_T = 270;
var NATT_L = 0.45;
var GRODD = 0.35;
function grow(w2, dt) {
  const L = [], S3 = [], T2 = [];
  for (const d of w2.deps.values()) {
    if (d.k === "growlamp" && d.p > 0) L.push(d);
    else if (d.k === "sprinkler" && d.p > 0) S3.push(d);
    else if (d.k === "tank") {
      T2.push(d);
      const o2 = d.wtr;
      d.wtr = Math.min(400, d.wtr + dt * (w2.rain > 0.1 && outdoors(w2, d.x, d.y + 1.6, d.z) ? 4 * w2.rain : 0.35));
      if (Math.floor(o2 / 40) !== Math.floor(d.wtr / 40)) w2.mark("D", d.id);
    }
  }
  for (const d of w2.deps.values()) {
    if (!d.pl || !d.pl.some((p) => p)) continue;
    const lamp = L.reduce((q, l) => dist2(l.x, l.z, d.x, d.z) < 4.2 && l.y - d.y > 0.4 && l.y - d.y < 5 ? Math.max(q, l.p) : q, 0);
    const out = lamp < 1 && outdoors(w2, d.x, d.y, d.z);
    const light = Math.max(lamp, out ? clamp(w2.sun() * 1.3, NATT_L, 1) : 0.06);
    d.dose = light;
    const sp = S3.find((s) => dist2(s.x, s.z, d.x, d.z) < 4.2 && s.y > d.y && s.y - d.y < 5);
    const tank = sp ? T2.find((t) => t.wtr > 1 && Math.hypot(t.x - sp.x, t.z - sp.z) < 9) : void 0;
    let ch = false, mogen = false, torst = false;
    for (let i = 0; i < 4; i++) {
      const p = d.pl[i];
      if (!p) continue;
      const g0 = p.gr, w0 = p.w;
      const T22 = gn(p, "T"), H4 = gn(p, "H");
      const old = Math.floor(p.gr * 40), ow = Math.floor(p.w * 5);
      p.w -= dt / 240 * (1 + 0.32 * T22) * Math.max(0.4, 1 - 0.13 * H4) * /* en mogen planta dricker mindre */
      (p.gr >= 1 ? 0.4 : 1);
      if (sp && tank && p.w < 0.75) {
        p.w += 0.05 * dt * sp.p;
        tank.wtr -= 0.22 * dt;
      }
      if (out && w2.rain > 0.1) p.w += 0.03 * w2.rain * dt;
      p.w = clamp(p.w, 0, 1);
      const lt = Math.min(1, light * (1 + 0.1 * H4));
      if (p.w < 0.03) {
        const h0 = p.hp;
        p.hp -= dt / (180 + H4 * 30);
        if (h0 >= 0.6 && p.hp < 0.6) w2.saga("vissnar" + d.team, 60, d.team, "Plantorna vissnar! Vattna dem nu.", "bad");
      } else p.hp = Math.min(1, p.hp + dt / 90);
      if (p.gr < 1) {
        p.gr = Math.min(1, p.gr + dt / VAXT_T * (1 + 0.11 * gn(p, "G")) * (0.1 + 0.9 * lt) * (p.w > 0.03 ? 1 : 0) * (p.f > 0 ? 1.35 : 1));
      } else p.hp = p.hp;
      p.f = Math.max(0, p.f - dt);
      if (!p.x && p.gr > 0.5) {
        p.x = true;
        cross(w2, d.pl, i);
        ch = true;
      }
      if (p.hp <= 0) {
        d.pl[i] = null;
        ch = true;
        w2.team(d.team, "En planta torkade ut och dog", "bad");
        continue;
      }
      if (g0 < 1 && p.gr >= 1) mogen = true;
      if (w0 >= 0.2 && p.w < 0.2) torst = true;
      if (Math.floor(p.gr * 40) !== old || Math.floor(p.w * 5) !== ow) ch = true;
    }
    if (ch) w2.mark("D", d.id);
    if (mogen) w2.saga("mogen" + d.team, 40, d.team, "Sk\xF6rden \xE4r mogen", "good");
    if (torst) w2.saga("torst" + d.team, 60, d.team, "Plantorna \xE4r t\xF6rstiga. Vattna snart.", "bad");
  }
}
function cross(w2, pl, i) {
  const me = pl[i];
  let o2 = "";
  for (let s = 0; s < 6; s++) {
    const v = {};
    pl.forEach((p, j) => {
      if (!p || j !== i && p.gr < 0.25) return;
      const c = p.g[s];
      v[c] = (v[c] ?? 0) + (c === "X" || c === "T" ? 1 : 0.62) + (j === i ? 0.01 : 0);
    });
    let b = me.g[s], bv = -1;
    for (const [c, n3] of Object.entries(v)) if (n3 > bv + 1e-6) {
      bv = n3;
      b = c;
    }
    o2 += b;
  }
  if (o2 !== me.g) {
    me.g = o2;
  }
  void w2;
}
function plantSmell(p) {
  return p.gr > 0.55 ? Math.max(0.15, 0.9 - 0.2 * gn(p, "D")) : 0.1;
}
function waterCan(w2, a, it) {
  const e = w2.eye(a), f = { x: e.x + fwdX(a.ay) * 1.4, z: e.z + fwdZ(a.ay) * 1.4 };
  const src = waterNear(w2, a);
  let t = null, bd = 1.7, vid = 99;
  for (const d of w2.deps.values()) if (d.pl && Math.abs(d.y - a.mv.y) < 1.5) {
    const n3 = dist2(d.x, d.z, a.mv.x, a.mv.z), q = Math.min(
      dist2(d.x, d.z, f.x, f.z),
      /* den man står i eller tätt intill går också bra */
      n3 + 0.4
    );
    vid = Math.min(vid, n3);
    if (q < bd) {
      bd = q;
      t = d;
    }
  }
  if (t && (it.d ?? 0) > 0) {
    let any = false;
    for (const p of t.pl) if (p && p.w < 0.97) {
      p.w = Math.min(1, p.w + 0.09);
      any = true;
    }
    if (any) {
      it.d = Math.max(0, (it.d ?? 0) - 2.5);
      w2.mark("D", t.id);
      w2.fx("water", clamp(f.x, t.x - 0.6, t.x + 0.6), t.y + 0.38, clamp(f.z, t.z - 0.6, t.z + 0.6), 25);
      w2.snd("pour", t.x, t.y, t.z, 12);
    } else {
      a.cool = 1.4;
      w2.toast(a, t.pl.some((p) => p) ? "Plantorna har f\xE5tt nog med vatten" : "S\xE5 ett fr\xF6 f\xF6rst", "info");
    }
    return;
  }
  if (src && (it.d ?? 0) < 100) {
    if (src !== true) {
      if (src.wtr < 4) {
        w2.toast(a, "Tanken \xE4r tom", "bad");
        a.cool = 1;
        return;
      }
      src.wtr -= 3;
      if (w2.rng.chance(0.2)) w2.mark("D", src.id);
    }
    it.d = Math.min(100, (it.d ?? 0) + 6);
    w2.snd("pour", a.mv.x, a.mv.y, a.mv.z, 12);
    return;
  }
  if ((it.d ?? 0) <= 0) {
    a.cool = 1.2;
    w2.toast(a, "Kannan \xE4r tom. Fyll den vid vatten, brunn, brandpost eller tank.", "bad");
  } else if (!src) {
    a.cool = 1.4;
    w2.toast(a, vid < 6 ? "G\xE5 n\xE4rmare odlingsl\xE5dan" : "H\xE4r finns inget att vattna", "info");
  }
}
function waterNear(w2, a) {
  for (const d of w2.deps.values()) if (d.k === "tank" && Math.hypot(d.x - a.mv.x, d.z - a.mv.z) < 2.4 && Math.abs(d.y - a.mv.y) < 2) return d;
  if (a.mv.sw || a.mv.y < -0.9 && !a.mv.tn) return true;
  for (const p of w2.m.props) if ((p.t === "hydrant" || p.t === "well" || p.t === "fountain") && dist2(p.x, p.z, a.mv.x, a.mv.z) < (p.t === "fountain" ? 3.6 : 2.2)) return true;
  return w2.col.height(a.mv.x + fwdX(a.ay) * 2, a.mv.z + fwdZ(a.ay) * 2) < -1.4 ? true : null;
}
function machines(w2, dt) {
  const rig = [], cool = [], rout = [];
  for (const d of w2.deps.values()) {
    if (d.k === "rig") rig.push(d);
    else if ((d.k === "ac" || d.k === "fan") && d.p > 0) cool.push(d);
    else if (d.k === "router" && d.p > 0.5) rout.push(d);
  }
  for (const d of rig) {
    const g = gpus(d);
    let tgt = (w2.night ? 14 : 20) + (outdoors(w2, d.x, d.y, d.z) ? -8 : 0);
    if (d.p > 0) tgt += 11 * g;
    for (const o2 of rig) if (o2 !== d && o2.p > 0 && Math.hypot(o2.x - d.x, o2.z - d.z) < 5 && Math.abs(o2.y - d.y) < 2.5) tgt += 5 * gpus(o2);
    for (const c of cool) if (Math.hypot(c.x - d.x, c.z - d.z) < 6 && Math.abs(c.y - d.y) < 3) tgt -= (c.k === "ac" ? 34 : 11) * c.p;
    const oh = d.heat;
    d.heat = damp(d.heat, Math.max(8, tgt), 0.03, dt);
    const eff = d.heat < 60 ? 1 : d.heat < 80 ? 0.6 : 0.25;
    if (d.p > 0 && g) {
      d.coin += g * 0.4 / 60 * dt * d.p * eff;
      if (d.heat > 86 && w2.rng.chance(0.012 * dt)) {
        take(d.s, "gpu", 1);
        w2.fx("sparks", d.x, d.y + 0.6, d.z, 40);
        w2.snd("zap", d.x, d.y, d.z, 30);
        w2.team(d.team, "Ett grafikkort brann upp av v\xE4rmen!", "bad");
        w2.mark("D", d.id);
      }
    }
    if (d.coin > 0 && rout.some((r) => r.team === d.team && Math.hypot(r.x - d.x, r.z - d.z) < 30)) {
      w2.coins += d.coin;
      d.coin = 0;
      d.v = 1;
    } else if (d.coin > 0.01) d.v = 0;
    if (Math.floor(oh / 5) !== Math.floor(d.heat / 5)) w2.mark("D", d.id);
  }
  for (const d of w2.deps.values()) {
    if (d.k === "dryer" && count(d.s, "bud")) {
      d.t += dt * (d.p ? 1.4 : 1);
      while (d.t >= 0.9 && count(d.s, "bud")) {
        d.t -= 0.9;
        const left = conv(d.s, "bud", 1, "weed", 1);
        if (!left) break;
      }
      w2.mark("D", d.id);
    } else if (d.k === "packer" && d.p > 0 && count(d.s, "weed")) {
      d.t += dt * d.p;
      while (d.t >= 0.7 && count(d.s, "weed")) {
        d.t -= 0.7;
        if (!conv(d.s, "weed", 1, "pack", 1)) break;
      }
      if (w2.tick % 60 < 30) w2.snd("pack", d.x, d.y + 0.8, d.z, 14);
      w2.mark("D", d.id);
    } else if (d.k === "still") {
      const tank = [...w2.deps.values()].find((t) => t.k === "tank" && t.team === d.team && t.wtr >= 8 && Math.hypot(t.x - d.x, t.z - d.z) < 9);
      if (d.t > 0) {
        if (d.p > 0) {
          d.t -= dt * d.p;
          if (d.t <= 0) {
            d.t = 0;
            addTo(d.s, "moon", 3);
            w2.snd("ding", d.x, d.y + 1, d.z, 25);
          }
          w2.mark("D", d.id);
        }
      } else if (d.p > 0 && tank && count(d.s, "potato") >= 10 && count(d.s, "sugar") >= 3) {
        take(d.s, "potato", 10);
        take(d.s, "sugar", 3);
        tank.wtr -= 8;
        d.t = 55;
        w2.mark("D", d.id);
      }
    } else if (DEPLOY[d.k].use === "door" && d.on && w2.t > d.t) {
      let any = false;
      for (const a of w2.actors.values()) if (!a.gone && Math.hypot(a.mv.x - d.x, a.mv.z - d.z) < (DEPLOY[d.k].w > 2 ? 3 : 1.6)) {
        any = true;
        break;
      }
      if (!any && DEPLOY[d.k].w > 2) {
        for (const c of w2.cars.values()) if (dist2(c.x, c.z, d.x, d.z) < 5.5) any = true;
      }
      if (any) d.t = w2.t + 1.5;
      else toggleDoor(w2, d, false);
    } else if (d.k === "mur") {
      for (const a of w2.actors.values()) if (a.kind === "pl" && a.st === OK && !a.car && Math.abs(a.mv.y - d.y - 3) < 0.6 && dist2(a.mv.x, a.mv.z, d.x, d.z) < 2.2) w2.hurt(a, 14, null, "taggtr\xE5d", { raw: true });
    } else if (d.k === "cam" && d.p > 0.5) sentry(w2, d, 20, 0.45, rout.some((r) => Math.hypot(r.x - d.x, r.z - d.z) < 30));
    else if (d.k === "alarm" && d.p > 0.5) {
      for (const a of w2.actors.values()) if (a.kind === "pl" && a.team !== d.team && a.st === OK && !a.mv.tn && Math.hypot(a.mv.x - d.x, a.mv.y + 1 - d.y, a.mv.z - d.z) < 7 && w2.t > d.t) {
        d.t = w2.t + 12;
        w2.snd("alarmhome", d.x, d.y, d.z, 90);
        w2.team(d.team, "R\xF6relselarmet tjuter!", "bad");
        w2.emit({ e: "ping", tm: d.team, x: a.mv.x, y: a.mv.y, z: a.mv.z, k: "enemy" });
      }
    } else if (d.k === "cupboard" && w2.tick % 90 < 30) {
      let b = null;
      for (const p of w2.pieces.values()) if (p.team === d.team && p.hp < pieceHp(p.k, p.g) - 1 && w2.t - p.hurt > 20 && dist2(p.x, p.z, d.x, d.z) < 20 && (!b || p.hp / pieceHp(p.k, p.g) < b.hp / pieceHp(b.k, b.g))) b = p;
      if (b) {
        const c = Object.fromEntries(Object.entries(pieceCost(b.k, b.g)).map(([k, n3]) => [k, Math.max(1, Math.ceil(n3 * 0.1))]));
        if (canPay(d.s, c)) {
          pay(d.s, c);
          b.hp = Math.min(pieceHp(b.k, b.g), b.hp + pieceHp(b.k, b.g) * 0.25);
          w2.mark("P", b.id);
        }
      } else {
        let e = null;
        for (const p of w2.deps.values()) {
          const f = DEPLOY[p.k];
          if (p.team === d.team && (f.link || f.use === "door") && p.hp < f.hp - 1 && w2.t - p.hurt > 20 && dist2(p.x, p.z, d.x, d.z) < YARD + 2 && (!e || p.hp / f.hp < e.hp / DEPLOY[e.k].hp)) e = p;
        }
        if (e) {
          const f = DEPLOY[e.k], c = Object.fromEntries(Object.entries(f.cost).map(([k, n3]) => [k, Math.max(1, Math.ceil(n3 * 0.1))]));
          if (canPay(d.s, c)) {
            pay(d.s, c);
            e.hp = Math.min(f.hp, e.hp + f.hp * 0.25);
            w2.mark("D", e.id);
          }
        }
      }
    } else if (d.k === "spikes") for (const c of w2.cars.values()) {
      if (c.flat || Math.hypot(c.vx, c.vz) < 2 || dist2(c.x, c.z, d.x, d.z) > CARS[c.k].hl + 1.6) continue;
      c.flat = true;
      w2.snd("tire", c.x, c.y, c.z, 60);
      w2.mark("V", c.id);
      hurtDep(w2, d.id, 60, "melee", null);
    }
    else if (d.k === "kamin") elda(w2, d);
    else if (d.k === "switch" || d.k === "stereo") d.p = d.k === "switch" ? d.on ? 1 : 0 : d.p;
  }
}
function conv(s, a, n3, b, m) {
  take(s, a, n3);
  if (addTo(s, b, m) > 0) {
    addTo(s, a, n3);
    return false;
  }
  return true;
}
function sentry(w2, d, r, cone, net) {
  if (!net || w2.t < d.t) return;
  for (const a of w2.actors.values()) {
    if (a.kind !== "pl" || a.team === d.team || a.st !== OK) continue;
    const dx = a.mv.x - d.x, dz = a.mv.z - d.z, l = Math.hypot(dx, dz);
    if (l > r || (dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw)) / (l || 1) < cone) continue;
    if (!w2.col.los(d.x + Math.sin(d.yaw) * 0.3, d.y, d.z + Math.cos(d.yaw) * 0.3, a.mv.x, a.mv.y + 1.3, a.mv.z)) continue;
    d.t = w2.t + 14;
    w2.team(d.team, "Kameran ser polis vid huset!", "bad");
    w2.emit({ e: "ping", tm: d.team, x: a.mv.x, y: a.mv.y, z: a.mv.z, k: "enemy" });
    return;
  }
}
function traps(w2) {
  for (const d of w2.deps.values()) {
    if (d.k !== "trap" || w2.t < d.t || !count(d.s, "a12")) continue;
    for (const a of w2.actors.values()) {
      if (a.kind !== "pl" || a.team === d.team || a.st !== OK || a.car) continue;
      const dx = a.mv.x - d.x, dz = a.mv.z - d.z, l = Math.hypot(dx, dz);
      if (l > 8.5 || Math.abs(a.mv.y - d.y) > 1.6 || (dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw)) / (l || 1) < 0.72 || !w2.col.los(d.x + Math.sin(d.yaw) * 0.5, d.y + 0.75, d.z + Math.cos(d.yaw) * 0.5, a.mv.x, a.mv.y + 1.1, a.mv.z, F_SHOT)) continue;
      take(d.s, "a12", 1);
      d.t = w2.t + 1.3;
      w2.snd("shotgun", d.x, d.y + 0.8, d.z, 200);
      w2.emit({ e: "shot", a: 0, g: "shotgun", ...dRef(d), y: d.y + 0.78, h: [a.mv.x, a.mv.y + 1.1, a.mv.z, 6], r: 200 });
      w2.hurt(a, 52 * (1 - l / 14), null, "trap", { dx: dx / l, dz: dz / l });
      w2.mark("D", d.id);
      break;
    }
  }
}
var vaggBakom = (w2, d, h) => {
  const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw);
  return !!w2.col.raycast(d.x + nx * 0.2, d.y + h, d.z + nz * 0.2, -nx, 0, -nz, 0.8, F_MOVE, d.id);
};
function collapse(w2) {
  const l = [...w2.pieces.values()];
  const before = l.map((p) => p.st);
  const bad = stability(l);
  l.forEach((p, i) => {
    if (Math.abs(p.st - before[i]) > 0.05) w2.mark("P", p.id);
  });
  w2.stabDirty = false;
  if (bad.length) {
    for (const p of bad) removePiece(w2, p.id);
    w2.snd("collapse", bad[0].x, bad[0].y, bad[0].z, 120);
    w2.stabDirty = true;
  }
  for (const d of [...w2.deps.values()]) {
    const def = DEPLOY[d.k];
    if (def.link) continue;
    if (d.pid) {
      if (!w2.pieces.has(d.pid)) removeDep(w2, d.id, true);
      continue;
    }
    if (def.at === "floor" || def.at === "any" || def.at === "ground") {
      const g = w2.col.ground(d.x, d.z, 0.15, d.y + 0.12, d.id).y;
      if (d.y - g > 0.25 && !(PAVAGG.has(d.k) && vaggBakom(w2, d, def.h / 2))) removeDep(w2, d.id, true);
    } else if (def.at === "ceil") {
      const c = w2.col.ceiling(d.x, d.z, 0.1, d.y - 0.2, d.id);
      if (c > d.y + 0.3) removeDep(w2, d.id, true);
    } else if (def.at === "wall" && !vaggBakom(w2, d, 0)) removeDep(w2, d.id, true);
  }
}
function cluster(w2) {
  w2.baseDirty = false;
  const pts = [];
  for (const p of w2.pieces.values()) if (p.team === CRIME) pts.push({ x: p.x, y: p.y, z: p.z, h: 0 });
  for (const d of w2.deps.values()) if (d.team === CRIME && d.k !== "stash" && d.k !== "tunnel" && !DEPLOY[d.k].link) pts.push({ x: d.x, y: d.y, z: d.z, h: DEPLOY[d.k].hot ?? 0, d });
  const used = new Array(pts.length).fill(false);
  const old = w2.bases;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (used[i]) continue;
    const g = [i];
    used[i] = true;
    for (let q = 0; q < g.length; q++) for (let j = 0; j < pts.length; j++) if (!used[j] && dist2(pts[g[q]].x, pts[g[q]].z, pts[j].x, pts[j].z) < 13) {
      used[j] = true;
      g.push(j);
    }
    if (g.length < 3 && !g.some((q) => pts[q].h > 0)) continue;
    let x = 0, y = 0, z = 0;
    for (const q of g) {
      x += pts[q].x;
      y += pts[q].y;
      z += pts[q].z;
    }
    x /= g.length;
    y /= g.length;
    z /= g.length;
    let r = 3;
    for (const q of g) r = Math.max(r, dist2(x, z, pts[q].x, pts[q].z) + 2);
    const m = old.find((b2) => !out.includes(b2) && dist2(b2.x, b2.z, x, z) < Math.max(18, b2.r));
    const an = w2.rng.next() * 6.28, of = 22 + w2.rng.next() * 38;
    const b = m ?? { ...nyBas(), id: w2.id(), ox: Math.cos(an) * of, oz: Math.sin(an) * of, born: w2.t };
    b.x = x;
    b.y = y;
    b.z = z;
    b.r = r;
    out.push(b);
  }
  for (const b of old) if (!out.includes(b) && b.state === "raid") out.push(b);
  w2.bases = out;
}
function stepBase(w2, dt) {
  if (w2.stabDirty && w2.tick % 3 === 0) collapse(w2);
  if (w2.baseDirty && w2.tick % 15 === 1) cluster(w2);
  const s = w2.tick % 30;
  if (s === 2) power(w2);
  if (s === 5) grow(w2, 1);
  if (s === 9) machines(w2, 1);
  if (s === 13) rorpost(w2);
  if (s === 15) skordar(w2, 1);
  if (w2.tick % 6 === 4) {
    traps(w2);
    vakter(w2, 0.2);
    dorrar(w2, 0.2);
  }
  void dt;
}

// src/shared/sim/police.ts
var D4 = { x: 0, y: 0, z: 0 };
var EV_NEED = 60;
var RAID_T = 300;
var WAIT_T = 20;
var HEAT = /* @__PURE__ */ new Set(["growlamp", "rig", "still", "gen", "dryer"]);
var inBase = (b, d) => d.team === CRIME && dist2(b.x, b.z, d.x, d.z) < b.r + 6;
var EV_CAP = { lukt: 45, v\u00E4rme: 45, el: 35, ljud: 25, syn: 55, vittnen: 35, tips: 30, gripanden: 36, krypto: 30, dr\u00F6nare: 40, kunder: 40 };
function takt(w2) {
  const c = w2.players(COP).some((p) => !p.bot), k = w2.players(CRIME).some((p) => !p.bot);
  return c === k ? 1 : (k ? [0.6, 1, 1.2] : [1.4, 1, 0.85])[w2.skill] ?? 1;
}
function addEv(w2, b, n3, src) {
  if (b.imm > w2.t || b.state === "raid" || b.state === "wait" || n3 <= 0) return;
  n3 *= clamp((w2.t - b.born - 90) / 390, 0.08, 1) * takt(w2);
  const cap = EV_CAP[src] ?? 60;
  const s = b.src[src] ?? 0;
  const q = Math.min(n3, cap - s);
  if (q <= 0) return;
  b.src[src] = s + q;
  const was = b.ev;
  b.ev = Math.min(100, b.ev + q);
  if (was < 20 && b.ev >= 20) {
    w2.team(COP, `Spaning: misst\xE4nkt verksamhet i ${w2.place(b.x, b.z)}`, "cop", "Spaningsroteln");
    w2.emit({ e: "ping", tm: COP, x: b.x + b.ox, y: b.y, z: b.z + b.oz, k: "tip", r: 70 });
  }
  if (b.ev >= EV_NEED && b.state === "none") {
    b.state = "ready";
    w2.team(COP, `Bevisen r\xE4cker! Beg\xE4r husrannsakan mot basen i ${w2.place(b.x, b.z)}.`, "good", "\xC5klagaren");
    w2.team(CRIME, "Snacket g\xE5r: polisen har \xF6gonen p\xE5 ert hus", "bad", "Kontakten");
  }
  w2.mark("b", b.id);
}
function requestWarrant(w2, a, id) {
  if (a.team !== COP) return;
  const b = w2.bases.find((q) => q.id === id);
  if (!b || b.state !== "ready") {
    w2.toast(a, "Bevisen r\xE4cker inte \xE4n", "bad");
    return;
  }
  if (w2.bases.some((q) => q.state === "wait" || q.state === "raid")) {
    w2.toast(a, "En insats i taget", "bad");
    return;
  }
  b.state = "wait";
  b.t = WAIT_T;
  w2.team(COP, `Husrannsakan godk\xE4nd. Klar om ${WAIT_T} sekunder. Samla er!`, "cop", "\xC5klagaren");
  w2.mark("b", b.id);
}
function baseHot(w2, b) {
  let v = 0;
  for (const d of w2.deps.values()) if (inBase(b, d)) v += depHot(d);
  return v;
}
function depHot(d) {
  let v = DEPLOY[d.k].hot ?? 0;
  if (d.k === "planter" && !d.pl?.some((p) => p)) v = 0;
  if (d.pl) {
    for (const p of d.pl) if (p) v += 250 + 1100 * p.gr;
  }
  if (d.s) {
    for (const s of d.s) if (s) v += (s.k === "gpu" ? 1500 : ITEMS[s.k]?.hot ?? 0) * s.n;
  }
  return v;
}
function startRaid(w2, b) {
  b.state = "raid";
  b.t = RAID_T;
  b.seized = b.av = 0;
  b.hot = baseHot(w2, b);
  w2.team(COP, "RAZZIA! Ni har fem minuter. Ta beslagen till polishuset.", "cop", "Insatsledaren");
  w2.team(CRIME, "RAZZIA! Polisen har r\xE4tt att bryta sig in i ert hus!", "bad", "Kontakten");
  w2.emit({ e: "raid", x: b.x, y: b.y, z: b.z, id: b.id });
  w2.mark("b", b.id);
}
function endRaid(w2, b, why) {
  b.state = "cool";
  b.t = 0;
  b.imm = w2.t + 360;
  b.ev = 0;
  b.src = {};
  const p = b.seized;
  if (p >= 5) w2.score(COP, 7, "Lyckad razzia");
  w2.team(COP, `Razzian \xE4r \xF6ver. ${why} ${p} po\xE4ng i beslag.`, "cop", "Insatsledaren");
  w2.team(CRIME, `Razzian \xE4r \xF6ver. Ni \xE4r skyddade i sex minuter.`, "good", "Kontakten");
  w2.emit({ e: "raidend", p });
  w2.mark("b", b.id);
}
var seizeCap = (b) => Math.max(10, Math.ceil(b.hot / 1e3 * 0.42));
function seizeKvar(w2, a, b) {
  const tak = seizeCap(b), k = tak - b.seized;
  return a.bot && b.t > 60 && w2.players(COP).some((q) => !q.bot && q.st === OK && dist2(q.mv.x, q.mv.z, b.x, b.z) < b.r + 45) ? Math.min(k, Math.ceil(tak / 2) - (b.av ?? 0)) : k;
}
function seize(w2, a, d) {
  const b = w2.bases.find((q) => q.state === "raid" && dist2(q.x, q.z, d.x, d.z) < q.r + 14);
  if (!b || a.team !== COP) return;
  const cap = seizeKvar(w2, a, b);
  if (cap <= 0) {
    w2.toast(a, "Ni har tagit allt som beslutet till\xE5ter", "cop");
    return;
  }
  let v = 0;
  const name = DEPLOY[d.k].n.toLowerCase();
  if (d.pl) {
    for (let i = 0; i < 4; i++) {
      const p = d.pl[i];
      if (p) {
        v += 250 + 1100 * p.gr;
        d.pl[i] = null;
      }
    }
    v += 300;
    removeDep(w2, d.id, false);
    w2.fx("leaves", d.x, d.y + 0.8, d.z, 40);
  } else {
    if (d.s) for (let i = 0; i < d.s.length; i++) {
      const s = d.s[i];
      if (!s) continue;
      const h = s.k === "gpu" ? 1500 : ITEMS[s.k]?.hot ?? 0;
      if (!h) continue;
      const room = Math.max(0, cap * 1e3 - v);
      if (room <= 0) break;
      const n4 = Math.min(s.n, Math.ceil(room / h));
      v += h * n4;
      s.n -= n4;
      if (s.n <= 0) d.s[i] = null;
    }
    const self = DEPLOY[d.k].hot ?? 0;
    if (self) {
      v += self;
      removeDep(w2, d.id, true);
    } else w2.mark("D", d.id);
  }
  const n3 = Math.max(1, Math.min(cap, Math.round(v / 1e3)));
  if (v < 200) {
    w2.toast(a, "Inget olagligt h\xE4r", "info");
    return;
  }
  b.seized += n3;
  if (a.bot) b.av = (b.av ?? 0) + n3;
  a.stats.seized += n3;
  w2.giveOrDrop(a, "evid", n3);
  w2.toast(a, `Beslagtog ${name}: ${n3} po\xE4ng. K\xF6r det till polishuset!`, "cop");
  w2.team(CRIME, `Polisen tog ${name}`, "bad");
  w2.snd("seize", d.x, d.y + 0.6, d.z, 24);
  w2.mark("b", b.id);
}
function depositEvidence(w2, a) {
  const n3 = count(a.inv, "evid");
  if (!n3) return;
  take(a.inv, "evid", n3);
  for (const c of w2.cars.values()) if (c.team === COP && c.cont && dist2(c.x, c.z, w2.m.shells.find((s) => s.key === "polis").x, w2.m.shells.find((s) => s.key === "polis").z) < 46) {
    const t = w2.conts.get(c.cont);
    if (t) {
      const m = count(t.s, "evid");
      if (m) {
        take(t.s, "evid", m);
        w2.evStock += m;
        w2.score(COP, m, "Beslag ur bilen");
        w2.match.seized += m;
        w2.budget += m * 25;
      }
    }
  }
  w2.evStock += n3;
  w2.match.seized += n3;
  w2.budget += n3 * 25;
  w2.score(COP, n3, "Beslag inl\xE4mnat");
  w2.snd("ding", a.mv.x, a.mv.y + 1, a.mv.z, 12);
  w2.team(COP, `${a.name} l\xE4mnade in beslag: ${n3} po\xE4ng`, "good");
  w2.mark("w", 0);
  w2.m.heists.forEach((h, i) => {
    if (h.k === "evidence") w2.mark("h", i);
  });
}
function askPed(w2, a, b) {
  const n3 = b.npc;
  if (n3.talk > w2.t) {
    w2.toast(a, `${b.name}: Jag har redan sagt allt jag vet.`, "info");
    return;
  }
  n3.talk = w2.t + 150;
  const vil = b.kind === "buyer" ? w2.m.villages.findIndex((v) => "handel-" + v.key === b.key) : -1;
  if (vil >= 0 && w2.rng.chance(w2.villages[vil].rep * 0.09)) {
    w2.toast(a, `${b.name}: Vi pratar inte med polisen h\xE4r.`, "bad");
    return;
  }
  const near4 = w2.players(CRIME).filter((c) => c.st === OK && dist2(c.mv.x, c.mv.z, a.mv.x, a.mv.z) < 130 && (c.wanted > 0 || c.mask || w2.armed(c)))[0];
  if (near4 && w2.rng.chance(0.75)) {
    const r = 18, x = near4.mv.x + (w2.rng.next() - 0.5) * r * 2, z = near4.mv.z + (w2.rng.next() - 0.5) * r * 2;
    w2.toast(a, `${b.name}: N\xE5gon skum typ gick mot ${w2.place(x, z)}!`, "cop");
    w2.emit({ e: "ping", tm: COP, x, y: near4.mv.y, z, k: "tip", r });
    return;
  }
  const base = w2.bases.filter((q) => q.hot > 0 && q.imm < w2.t).sort((p, q) => q.hot - p.hot)[0];
  if (base && w2.rng.chance(vil >= 0 ? 0.85 : 0.6)) {
    const e = w2.rng.range(3, 7) + (vil >= 0 ? 3 : 0);
    addEv(w2, base, e, "vittnen");
    w2.toast(a, `${b.name}: ${w2.rng.pick(["Det luktar konstigt", "Det lyser hela n\xE4tterna", "Folk b\xE4r l\xE5dor sent", "Elen blinkar j\xE4mt"])} i ${w2.place(base.x, base.z)}. (+${Math.round(e)} bevis)`, "cop");
    return;
  }
  w2.toast(a, `${b.name}: ${w2.rng.pick(["Inte sett n\xE5got.", "Fr\xE5ga p\xE5 macken.", "Lugnt h\xE4r, konstapeln.", "Jag har br\xE5ttom.", "Bra att ni syns ute!"])}`, "info");
}
function armoryBuy(w2, a, i) {
  const r = ARMORY[i];
  const h = w2.m.hq.armory;
  if (!r || a.team !== COP || a.st !== OK || dist2(a.mv.x, a.mv.z, h.x, h.z) > 5) return;
  if (w2.budget < r[2]) {
    w2.toast(a, "Anslaget r\xE4cker inte", "bad");
    return;
  }
  const g = GUNS[r[0]];
  const left = give(a, r[0], r[1], g ? g.mag : r[0] === "vest2" ? 100 : void 0);
  if (left) {
    if (left < r[1]) take(a.inv, r[0], r[1] - left);
    w2.toast(a, "Du har inte plats", "bad");
    return;
  }
  w2.budget -= r[2];
  w2.snd("equip", a.mv.x, a.mv.y + 1, a.mv.z, 10);
  w2.mark("w", 0);
}
var JOBS = [
  { k: "theft", txt: "Snatteri p\xE5 N\xE4rlivs", at: () => ({ x: -11.8, z: 86, shell: 189 }) },
  { k: "fight", txt: "Br\xE5k utanf\xF6r Klubb Midnatt", at: () => ({ x: -6.6, z: 160 }) },
  { k: "drunk", txt: "Berusad person i hamnen", at: (w2) => ({ x: w2.rng.range(-80, 80), z: 201 }) },
  { k: "elk", txt: "\xC4lg p\xE5 v\xE4gen", at: (w2) => {
    const n3 = w2.rng.pick(w2.m.nav.filter((q) => q.z < 0 && q.z > -120));
    return { x: n3.x, z: n3.z };
  } },
  { k: "park", txt: "Felparkerad bil blockerar gatan", at: (w2) => {
    const c = w2.rng.pick(w2.m.cars.filter((q) => q.z > 10 && Math.abs(q.x) < 120 && !q.k.startsWith("police")));
    return { x: c.x + 1.8, z: c.z };
  } },
  { k: "noise", txt: "St\xF6rande musik i byn", at: (w2) => {
    const v = w2.rng.pick(w2.m.villages);
    return { x: v.x + 4, z: v.z + 3 };
  } }
];
function spawnCall(w2) {
  const j = w2.rng.pick(JOBS.filter((q) => !w2.calls.some((c) => c.k === q.k)));
  const p = j.at(w2);
  const y = w2.col.ground(p.x, p.z, 0.3, groundHeight(w2.m, p.x, p.z) + 1).y;
  let npc = 0;
  if (j.k !== "park") {
    const a = w2.addActor(j.k === "elk" ? "elk" : "ped", CIV, j.k === "elk" ? "\xC4lg" : "Br\xE5kstake", randomLook(w2.rng.int(1, 1e6), true), p.x, y, p.z, w2.rng.next() * 6.28);
    a.npc = { home: { x: p.x, y, z: p.z, yaw: a.yaw }, shell: -1, path: -1, pi: 0, dir: 1, mood: 0, t: 0, fx: 0, fz: 0, tgt: 0, robbed: 0, talk: 0, hold: 0 };
    a.key = "call";
    npc = a.id;
    if (j.k === "drunk" || j.k === "fight") {
      a.emote = j.k === "fight" ? 5 : 3;
      a.emT = 1e9;
    }
  }
  w2.calls.push({ id: w2.id(), k: j.k, x: p.x, y, z: p.z, t: 200, txt: j.txt, npc, shell: p.shell ?? 0 });
  w2.team(COP, j.txt, "cop", "Sambandscentralen");
  w2.mark("w", 0);
}
function endCall(w2, id) {
  const i = w2.calls.findIndex((c2) => c2.id === id);
  if (i < 0) return;
  const c = w2.calls[i];
  w2.calls.splice(i, 1);
  const a = c.npc ? w2.actors.get(c.npc) : null;
  if (a) w2.removeActor(a);
  w2.mark("w", 0);
}
function callDone(w2, a, id) {
  const c = w2.calls.find((q) => q.id === id);
  if (!c) return;
  w2.score(COP, 1, c.txt);
  w2.budget += 250;
  w2.toast(a, "Bra jobbat. +1 po\xE4ng, +250 i anslag", "good");
  w2.emit({ e: "gjort", to: a.id, k: "call" });
  const b = w2.bases.filter((q) => q.hot > 0)[0];
  if (b && w2.rng.chance(0.45)) {
    addEv(w2, b, 5, "tips");
    w2.toast(a, "Du fick ett tips om en misst\xE4nkt odling", "cop");
  }
  endCall(w2, id);
}
function stepPolice(w2, dt) {
  void dt;
  if (w2.tick % 6 === 3) {
    const cops = w2.players(COP).filter((c) => c.st === OK);
    for (const a of w2.players(CRIME)) {
      if (a.st !== OK && a.st !== 1) continue;
      for (const c of cops) {
        if (!w2.facing(c, a.mv.x, a.mv.z, 0.2) || w2.dold(a, c) || !w2.sees(c, a, 110)) continue;
        const d = dist2(a.mv.x, a.mv.z, c.mv.x, c.mv.z);
        if (a.wanted > 0 && (!a.car || d < 65)) {
          a.hunt += Math.min(0.2, a.seenT);
          a.seenT = 0;
        }
        const city = Math.abs(a.mv.x) < 131 && a.mv.z > 6;
        if (w2.armed(a) && !a.car && d < 60 && a.wanted < 1) {
          w2.crime(a, 1, "vapenbrott");
        } else if (city && a.mask && !a.car && d < 26 && a.wanted < 1) {
          a.wanted = 1;
          a.wantT = 45;
          a.seenT = 0;
          w2.toast(a, "Polisen reagerar p\xE5 din mask", "bad");
          w2.team(COP, `Maskerad person vid ${w2.place(a.mv.x, a.mv.z)}`, "cop");
        }
      }
    }
    for (const c of cops) if (heldK(c) === "scanner") {
      const e = w2.eye(c);
      dirFrom(c.ay, c.ap, D4);
      for (const b of w2.bases) {
        if (dist2(b.x, b.z, e.x, e.z) > 70 + b.r) continue;
        for (const d of w2.deps.values()) {
          if (!inBase(b, d) || !HEAT.has(d.k) || d.k !== "dryer" && d.p <= 0) continue;
          const x = d.x - e.x, y = d.y + 0.5 - e.y, z = d.z - e.z, l = Math.hypot(x, y, z);
          if (l > 46 || (x * D4.x + y * D4.y + z * D4.z) / l < 0.975) continue;
          addEv(w2, b, 0.8, "v\xE4rme");
          w2.emit({ e: "scan", to: c.id, id: d.id, x: d.x, y: d.y, z: d.z });
          break;
        }
      }
    }
  }
  if (w2.tick % 30 !== 17) return;
  w2.budget += 1.5;
  w2.callT -= 1;
  if (w2.callT <= 0) {
    w2.callT = 75 + w2.rng.next() * 70;
    if (w2.calls.length < 3 && w2.players(COP).length) spawnCall(w2);
  }
  for (const c of [...w2.calls]) {
    c.t -= 1;
    if (c.t <= 0) endCall(w2, c.id);
  }
  for (const b of [...w2.bases]) {
    if (b.state === "wait") {
      b.t -= 1;
      if (b.t <= 0) startRaid(w2, b);
      w2.mark("b", b.id);
      continue;
    }
    if (b.state === "raid") {
      b.t -= 1;
      if (b.t % 5 < 1) w2.mark("b", b.id);
      const cap = seizeCap(b);
      if (b.t <= 0) endRaid(w2, b, "Tiden \xE4r ute.");
      else if (b.seized >= cap) endRaid(w2, b, "Allt som beslutet g\xE4llde \xE4r taget.");
      else if (baseHot(w2, b) < 300 && b.t < RAID_T - 15) endRaid(w2, b, "Huset \xE4r t\xF6mt.");
      continue;
    }
    if (b.state === "cool" && w2.t > b.imm) b.state = "none";
    let smell = 0, pow = 0, hot = 0, gen = false;
    const filt = [];
    for (const d of w2.deps.values()) if (d.k === "filter" && d.p > 0.5 && inBase(b, d)) filt.push(d);
    for (const d of w2.deps.values()) {
      if (!inBase(b, d)) continue;
      hot += depHot(d);
      let s = 0;
      if (d.pl) {
        for (const p of d.pl) if (p) s += plantSmell(p);
      }
      if (d.s) s += count(d.s, "bud") * 0.03 + count(d.s, "weed") * 0.02;
      if (d.k === "still" && d.t > 0) s += 0.8;
      if (s > 0 && filt.some((f) => Math.hypot(f.x - d.x, f.z - d.z) < 8.5)) s *= 0.08;
      if (grasrok(d)) s += 2.2;
      smell += s;
      if (d.k === "gen" && d.p > 0) gen = true;
      if (d.k === "tap" && d.on) pow += 1;
    }
    if (pow) {
      const act = [...w2.deps.values()].filter((d) => inBase(b, d) && d.p > 0 && (DEPLOY[d.k].pw ?? 0) < 0);
      let use = 0;
      for (const d of act) use += d.k === "rig" ? 1 + 3 * count(d.s, "gpu") : -DEPLOY[d.k].pw;
      pow = use;
    }
    b.smell = smell;
    b.pow = pow;
    b.hot = hot;
    if (hot > 0) {
      addEv(w2, b, pow > 6 ? (pow - 6) * 7e-3 : 0, "el");
      addEv(w2, b, smell * 0.024, "lukt");
      for (const c of w2.players(COP)) {
        if (c.st !== OK) continue;
        const d = dist2(c.mv.x, c.mv.z, b.x, b.z);
        if (!c.car && smell > 0.6 && d < b.r + 17) {
          addEv(w2, b, 1, "lukt");
          if (w2.t - (b.scan || -99) > 25) {
            b.scan = w2.t;
            w2.toast(c, "Det luktar gr\xE4s h\xE4r\u2026", "cop");
          }
        }
        if (gen && d < b.r + 30) addEv(w2, b, 0.5, "ljud");
        if (d < b.r + 28) {
          const e = w2.eye(c);
          for (const q of w2.deps.values()) {
            if (!inBase(b, q) || !(q.pl && q.pl.some((p) => p) || q.k === "rig" || q.k === "still" || vapenSyns(q) || q.k === "growlamp" && q.p > 0)) continue;
            const y = q.y + (q.k === "growlamp" ? -0.15 : q.k === "vapen" ? 0 : 0.6);
            if (Math.hypot(q.x - e.x, q.z - e.z) < 26 && w2.facing(c, q.x, q.z, 0.35) && w2.col.los(e.x, e.y, e.z, q.x, y, q.z, F_SIGHT, q.id)) {
              addEv(w2, b, 2.4, "syn");
              break;
            }
          }
        }
      }
    }
    if (b.ev > 0 && b.state === "none") b.ev = Math.max(0, b.ev - 0.012);
    if (w2.tick % 150 === 17) w2.mark("b", b.id);
  }
  void clamp;
}

// src/shared/data/emotes.ts
var SITTER = 13;
var PRATAR = 14;

// src/shared/sim/npc.ts
var MEN = ["G\xF6ran", "Lennart", "Kjell", "Olle", "Stig", "Ahmed", "Micke", "Tobbe", "Sven", "Hassan", "Jocke", "Urban", "Bosse", "Ali", "Elias"];
var WOMEN = ["Berit", "Gunilla", "Anneli", "Fatima", "Siv", "Maja", "Linda", "\xC5sa", "Ingrid", "Samira", "Ebba", "Kerstin", "Yasmin", "Tove", "Stina"];
var nyNpc = (x, y, z, yaw, shell) => ({ home: { x, y, z, yaw }, shell, path: -1, pi: 0, dir: 1, mood: 0, t: 0, fx: 0, fz: 0, tgt: 0, robbed: 0, talk: 0, hold: 0 });
function dress2(k, l, key = "") {
  if (k === "guard") {
    l.top = 3;
    l.topC = 0;
    l.topP = 0;
    l.jack = 1;
    l.jackC = 0;
    l.leg = 2;
    l.legC = 0;
    l.shoe = 2;
    l.shoeC = 0;
    l.hat = 0;
    l.glass = 1;
    l.h = 0.7;
    l.m = 0.8;
    l.w = 0.4;
  } else if (k === "clerk") {
    l.jack = 0;
    l.top = 9;
    l.topC = 6;
    l.topP = 0;
    l.hat = 0;
  } else if (k === "dealer") {
    l.sex = 0;
    l.hair = 6;
    l.hc = 5;
    l.beard = 6;
    l.jack = 5;
    l.jackC = 19;
    l.top = 2;
    l.topC = 1;
    l.topP = 0;
    l.hat = 2;
    l.hatC = 8;
    l.neck = 2;
    l.tat = [{ z: 9, d: 6, c: 0 }, { z: 11, d: 19, c: 0 }, { z: 0, d: 16, c: 0 }];
    l.w = 0.7;
    l.age = 0.8;
  } else if (k === "buyer") {
    l.age = 0.9;
    l.hc = 8;
    l.hat = 8;
    l.hatC = 16;
    l.top = 5;
    l.topP = 2;
    l.topC = 6;
    l.jack = 7;
    l.jackC = 11;
  } else if (k === "desk") {
    l.uni = 0;
    l.uhat = 0;
  } else if (k === "dancer") {
    l.jack = 0;
    l.top = l.sex ? 8 : 1;
    l.topC = 18;
    l.leg = l.sex ? 6 : 0;
    l.glass = 1;
    l.neck = 2;
  } else if (k === "bartender") {
    l.top = 5;
    l.topC = 0;
    l.topP = 0;
    l.jack = 7;
    l.jackC = 7;
  } else if (k === "seller") {
    const [top, topC, topP, jack, jackC, hat, hatC, shoe] = SELL[key] ?? SELL.frukt;
    l.top = top;
    l.topC = topC;
    l.topP = topP;
    l.jack = jack;
    l.jackC = jackC;
    l.hat = hat;
    l.hatC = hatC;
    l.shoe = shoe;
    l.leg = 0;
    l.legC = 19;
    l.glass = 0;
    l.mask = 0;
  }
}
var SELL = { frukt: [5, 6, 2, 7, 10, 8, 16, 2], blom: [9, 14, 0, 0, 0, 4, 15, 0], ost: [5, 1, 0, 7, 11, 8, 0, 4], fisk: [6, 3, 1, 7, 8, 1, 3, 6], honung: [6, 9, 0, 0, 0, 4, 15, 2], stick: [6, 7, 1, 0, 0, 6, 6, 5], icecart: [9, 1, 1, 0, 0, 2, 14, 0], bar: [5, 0, 0, 7, 8, 0, 0, 1] };
var FOLK = /* @__PURE__ */ new Set(["sitt", "prat", "runt"]);
function initNpcs(w2) {
  for (const s of w2.m.npcs) {
    const l = randomLook(w2.rng.int(1, 1e6), true);
    dress2(s.k, l, s.key);
    const a = w2.addActor(s.k, s.k === "guard" ? GUARD : CIV, s.k === "guard" ? "Vakt" : s.k === "dealer" ? "Rostig" : w2.rng.pick(l.sex ? WOMEN : MEN), l, s.x, s.y, s.z, s.yaw);
    a.npc = nyNpc(s.x, s.y, s.z, s.yaw, s.shell);
    a.key = s.key;
    if (s.k === "ped" && s.key !== "runt") {
      a.emote = s.key === "sitt" ? SITTER : PRATAR;
      a.emT = 1e9;
    }
    if (s.k === "dancer") {
      a.emote = 1;
      a.emT = 1e9;
    }
    if (s.k === "guard") {
      a.inv[0] = mk(s.key === "lager" ? "smg" : "pistol", 1, 999);
      a.sel = -1;
    }
  }
  w2.m.peds.forEach((p, i) => {
    for (let q = 0; q < (i < 4 ? 2 : 1); q++) {
      const l = randomLook(w2.rng.int(1, 1e6), true);
      const k = w2.rng.int(0, p.pts.length - 1), a0 = p.pts[k], b0 = p.pts[(k + 1) % p.pts.length], t = w2.rng.next();
      const x = a0.x + (b0.x - a0.x) * t, z = a0.z + (b0.z - a0.z) * t;
      const a = w2.addActor("ped", CIV, w2.rng.pick(l.sex ? WOMEN : MEN), l, x, w2.col.ground(x, z, 0.3, w2.col.height(x, z) + 0.6).y, z, 0);
      a.npc = nyNpc(x, a.mv.y, z, 0, -1);
      a.npc.path = i;
      a.npc.pi = k;
      a.npc.dir = w2.rng.sign();
      if (a.npc.dir < 0) a.npc.pi = (k + 1) % p.pts.length;
    }
  });
}
var I2 = noInput();
function walk(w2, a, x, z, run, turn = true, mod = MOD0) {
  const d = dist2(a.mv.x, a.mv.z, x, z);
  I2.mx = 0;
  I2.mz = d > 0.15 ? 1 : 0;
  I2.yaw = yawTo(a.mv.x, a.mv.z, x, z);
  I2.b = run ? B_SPRINT : 128;
  if (turn) a.yaw = dampAngle(a.yaw, I2.yaw, 9, TICK);
  stepMove(a.mv, I2, w2.col, mod);
  if (run) a.mv.st = 1;
  return d;
}
function panic(w2, a, x, z, t = 8) {
  const n3 = a.npc;
  if (!n3 || a.st !== OK || a.kind === "guard" || a.kind === "dealer" || a.kind === "buyer" || a.kind === "desk") return;
  if (a.kind === "clerk" || a.kind === "bartender") {
    n3.mood = 1;
    n3.t = Math.max(n3.t, 10);
    return;
  }
  if (n3.home.y - groundHeight(w2.m, n3.home.x, n3.home.z) > 3) {
    n3.mood = 3;
    n3.t = Math.max(n3.t, t);
    a.emote = 0;
    a.emT = 0;
    return;
  }
  n3.mood = 2;
  n3.t = Math.max(n3.t, t);
  n3.fx = x;
  n3.fz = z;
  if (a.kind === "dancer") {
    a.emote = 0;
    a.emT = 0;
  }
  if (w2.rng.chance(0.5)) w2.snd("scream" + (a.look.sex ? "f" : "m"), a.mv.x, a.mv.y + 1.5, a.mv.z, 45, 0.8);
}
function stepNpc(w2, a, dt) {
  const n3 = a.npc;
  if (!n3) return;
  const folk = FOLK.has(a.key);
  if (a.st === DEAD) {
    a.emote = 0;
    a.stT -= dt;
    if (!a.gone && a.stT <= 0) {
      if (a.key === "flyer" || a.key === "call" || a.key === "vakt" || a.key === "kund") {
        w2.removeActor(a);
        return;
      }
      a.gone = true;
      a.stT = 90;
      w2.mark("A", a.id);
    } else if (a.gone && a.stT <= 0 && !w2.actorNear(n3.home.x, n3.home.z, 24)) {
      a.gone = false;
      a.st = OK;
      a.hp = 100;
      a.mv = newMove(n3.home.x, n3.home.y, n3.home.z);
      a.yaw = n3.home.yaw;
      n3.mood = 0;
      n3.tgt = 0;
      if (a.kind === "guard") a.sel = -1;
      if (a.kind === "dancer") {
        a.emote = 1;
        a.emT = 1e9;
      }
      w2.mark("A", a.id);
    }
    return;
  }
  if (folk && w2.tick % 60 === a.id % 60) hemgang(w2, a, n3);
  if (a.gone) return;
  const near4 = w2.tick % 10 === a.id % 10 ? w2.actorNear(a.mv.x, a.mv.z, 130) : a.fx > 0;
  if (w2.tick % 10 === a.id % 10) a.fx = near4 ? 1 : 0;
  if (a.stun > 0) {
    a.hands = false;
    return;
  }
  if (n3.hold > 0) {
    n3.hold -= dt;
    a.hands = true;
    if (n3.hold <= 0) a.hands = false;
    return;
  }
  if (a.key === "kund") {
    stepKund(w2, a, n3, dt, near4);
    return;
  }
  if (a.kind === "guard") {
    guard(w2, a, n3, dt);
    return;
  }
  if (a.kind === "elk") {
    if (n3.mood === 2) {
      n3.t -= dt;
      const dx = a.mv.x - n3.fx, dz = a.mv.z - n3.fz, l = Math.hypot(dx, dz) || 1;
      walk(w2, a, a.mv.x + dx / l * 5, a.mv.z + dz / l * 5, true);
      if (n3.t <= 0) n3.mood = 0;
    }
    return;
  }
  if (a.kind === "clerk" || a.kind === "bartender") {
    if (w2.tick % 8 === a.id % 8) {
      let thr = null;
      for (const p of w2.players(CRIME)) if (p.st === OK && (w2.armed(p) || p.act && p.act.k.startsWith("h")) && dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 8 && w2.sees(a, p, 9)) thr = p;
      if (thr) {
        if (n3.mood !== 1) {
          n3.mood = 1;
          n3.robbed = w2.t;
          w2.snd("gasp", a.mv.x, a.mv.y + 1.5, a.mv.z, 15);
          w2.crime(thr, 1, "hot med vapen");
        }
        n3.t = 6;
        a.yaw = yawTo(a.mv.x, a.mv.z, thr.mv.x, thr.mv.z);
        if (n3.shell > 0 && w2.t - n3.robbed > 2.5) startAlarm(w2, n3.shell, thr, "r\xE5n");
      }
    }
    if (n3.mood === 1) {
      a.hands = true;
      n3.t -= dt;
      if (n3.t <= 0) {
        n3.mood = 0;
        a.hands = false;
        a.yaw = n3.home.yaw;
      }
    }
    return;
  }
  if (n3.mood === 2) {
    n3.t -= dt;
    const dx = a.mv.x - n3.fx, dz = a.mv.z - n3.fz, l = Math.hypot(dx, dz) || 1;
    const j = Math.sin(w2.t * 1.3 + a.id) * 0.5;
    const vx = dx / l + dz / l * j, vz = dz / l - dx / l * j;
    if (near4) walk(w2, a, a.mv.x + vx * 6, a.mv.z + vz * 6, true);
    if (n3.t <= 0) {
      n3.mood = 0;
      if (a.key === "flyer") {
        w2.removeActor(a);
      }
      if (a.kind === "dancer") {
        a.mv = newMove(n3.home.x, n3.home.y, n3.home.z);
        a.emote = 1;
        a.emT = 1e9;
      }
    }
    return;
  }
  if (n3.mood === 3) {
    n3.t -= dt;
    a.hands = n3.t > 0;
    a.mv.vx = a.mv.vz = 0;
    if (n3.t <= 0) n3.mood = 0;
    return;
  }
  if (folk) {
    plats2(w2, a, n3, dt, near4);
    return;
  }
  if (a.kind === "seller") {
    const d = dist2(a.mv.x, a.mv.z, n3.home.x, n3.home.z);
    if (d > 0.5) {
      n3.t += dt;
      if (!near4 || d < 1.3 || n3.t > 30) {
        a.mv = newMove(n3.home.x, n3.home.y, n3.home.z);
        n3.t = 0;
      } else follow(w2, a, n3.home.x, n3.home.z, false);
    } else {
      n3.t = 0;
      a.yaw = dampAngle(a.yaw, n3.home.yaw, 4, dt);
      a.mv.vx = a.mv.vz = 0;
    }
    return;
  }
  if (a.kind === "ped" && n3.path >= 0) {
    const P2 = w2.m.peds[n3.path].pts, t = P2[(n3.pi + (n3.dir > 0 ? 1 : -1) + P2.length) % P2.length];
    const off = a.id * 7 % 5 * 0.28 - 0.5;
    const tx = t.x + off, tz = t.z + off * 0.7;
    if (n3.t > 0) {
      n3.t -= dt;
      a.mv.vx = a.mv.vz = 0;
      return;
    }
    if (!near4) {
      const d2 = dist2(a.mv.x, a.mv.z, tx, tz), s = 1.35 * dt;
      if (d2 < 1) n3.pi = (n3.pi + n3.dir + P2.length) % P2.length;
      else {
        a.mv.x += (tx - a.mv.x) / d2 * s;
        a.mv.z += (tz - a.mv.z) / d2 * s;
      }
      return;
    }
    if (a.mv.y < -0.8 || a.mv.y > 2) {
      a.mv.y = w2.col.height(a.mv.x, a.mv.z) + 0.2;
    }
    let sx = 0;
    for (const b of w2.actors.values()) if (b !== a && !b.gone && !b.car && Math.abs(b.mv.x - a.mv.x) < 1.6 && Math.abs(b.mv.z - a.mv.z) < 1.6) sx = 0.9;
    const d = walk(w2, a, tx - fwdZ(a.yaw) * sx, tz + fwdX(a.yaw) * sx, false);
    if (d < 1.1) {
      n3.pi = (n3.pi + n3.dir + P2.length) % P2.length;
      if (w2.rng.chance(0.12)) n3.t = 2 + w2.rng.next() * 5;
    }
    if (Math.hypot(a.mv.vx, a.mv.vz) < 0.3) {
      n3.robbed += 0;
      n3.fx += dt;
      if (n3.fx > 2.5) {
        n3.fx = 0;
        n3.dir = -n3.dir;
        n3.pi = (n3.pi - n3.dir + P2.length) % P2.length;
        if (w2.rng.chance(0.4)) {
          a.mv.x += (tx - a.mv.x) * 0.08;
          a.mv.z += (tz - a.mv.z) * 0.08;
        }
      }
    } else n3.fx = 0;
    return;
  }
  if (a.kind === "dealer" || a.kind === "buyer" || a.kind === "desk") {
    if (w2.tick % 5 === 0) {
      let b = null, bd = 6;
      for (const p of w2.players()) {
        const d = dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z);
        if (d < bd) {
          bd = d;
          b = p;
        }
      }
      a.yaw = dampAngle(a.yaw, b ? yawTo(a.mv.x, a.mv.z, b.mv.x, b.mv.z) : n3.home.yaw, 5, dt * 5);
    }
  }
}
function hemgang(w2, a, n3) {
  const hem3 = w2.hour > 23.4 || w2.hour < 6.6 || a.key === "sitt" && w2.rain > 0.4;
  if (hem3 === a.gone || n3.mood) return;
  for (const p of w2.players()) if (!p.bot && dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 120) return;
  if (!hem3 && w2.sitsTagen(n3.home.x, n3.home.z, n3.home.y, a)) return;
  a.gone = hem3;
  if (!hem3) {
    a.mv = newMove(n3.home.x, n3.home.y, n3.home.z);
    a.yaw = n3.home.yaw;
  }
  w2.mark("A", a.id);
}
function plats2(w2, a, n3, dt, near4) {
  if (a.key !== "runt") {
    const d = dist2(a.mv.x, a.mv.z, n3.home.x, n3.home.z);
    if (d > 0.3) {
      a.emote = 0;
      n3.t += dt;
      if (!near4 || d < 1.25 || n3.t > 30) {
        a.mv = newMove(n3.home.x, n3.home.y, n3.home.z);
        n3.t = 0;
      } else follow(w2, a, n3.home.x, n3.home.z, false);
    } else {
      n3.t = 0;
      a.yaw = n3.home.yaw;
      a.mv.vx = a.mv.vz = 0;
      a.emote = a.key === "sitt" ? SITTER : PRATAR;
      a.emT = 1e9;
    }
    return;
  }
  if (!near4) {
    a.mv.vx = a.mv.vz = 0;
    return;
  }
  if (n3.t > 0) {
    n3.t -= dt;
    a.mv.vx = a.mv.vz = 0;
    return;
  }
  const ai = a.ai ??= { p: [], i: 0, t: 0 };
  const q = ai.p[ai.i];
  if (!q || ai.t <= 0) {
    ai.p = [];
    ai.i = 0;
    ai.t = 24;
    const v = w2.rng.next() * 6.283, r = 3 + w2.rng.next() * 13, s = w2.grid.spot(n3.home.x + Math.sin(v) * r, n3.home.z + Math.cos(v) * r, 1.5);
    a.mv.vx = a.mv.vz = 0;
    n3.t = 0.3;
    if (!s || Math.abs(w2.col.height(s[0], s[1]) - n3.home.y) > 2.5) return;
    const g = w2.grid.path(a.mv.x, a.mv.z, s[0], s[1], 1200, 40);
    if (g && g.length < 40) ai.p = g;
    return;
  }
  ai.t -= dt;
  if (walk(w2, a, q[0], q[1], false) < 0.6 && ++ai.i >= ai.p.length) {
    ai.p = [];
    n3.t = 1.5 + w2.rng.next() * 8;
  }
}
function guard(w2, a, n3, dt) {
  a.cool = Math.max(0, a.cool - dt);
  if (w2.tick % 6 === a.id % 6) {
    const old = n3.tgt ? w2.actors.get(n3.tgt) : null;
    const seesOld = old && old.st === OK && w2.sees(a, old, 40);
    if (seesOld) {
      n3.t = 9;
      n3.fx = old.mv.x;
      n3.fz = old.mv.z;
    } else if (n3.tgt && n3.t <= 0) {
      n3.tgt = 0;
      n3.mood = 0;
      a.sel = -1;
    }
    if (!n3.tgt) for (const p of w2.players(CRIME)) {
      if (p.st !== OK || dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) > 17) continue;
      const alarm = w2.alarms.get(n3.shell);
      const bad = w2.armed(p) || !!(p.act && ["hgrab", "hpick", "hdrill", "pick", "drill", "van"].includes(p.act.k)) || alarm && alarm.t > w2.t && (p.mask || p.wanted > 0);
      if (!bad || !w2.sees(a, p, 18)) continue;
      if (n3.mood === 0) {
        n3.mood = 1;
        n3.robbed = w2.t;
        w2.snd("guardwarn", a.mv.x, a.mv.y + 1.6, a.mv.z, 25);
        w2.toast(p, "Vakten: L\xE4gg ner vapnet!", "bad");
        a.sel = 0;
      } else if (w2.t - n3.robbed > 1.6 || alarm && alarm.t > w2.t) {
        n3.tgt = p.id;
        n3.mood = 2;
        n3.t = 9;
        if (n3.shell > 0) startAlarm(w2, n3.shell, p, "hot");
        for (const g of w2.actors.values()) if (g !== a && g.kind === "guard" && g.npc && !g.npc.tgt && g.st === OK && dist2(g.mv.x, g.mv.z, a.mv.x, a.mv.z) < 26) {
          g.npc.tgt = p.id;
          g.npc.mood = 2;
          g.npc.t = 9;
          g.sel = 0;
          g.npc.fx = p.mv.x;
          g.npc.fz = p.mv.z;
        }
      }
      break;
    }
    if (!n3.tgt && n3.mood === 1 && w2.t - n3.robbed > 6) {
      n3.mood = 0;
      a.sel = -1;
    }
  }
  const t = n3.tgt ? w2.actors.get(n3.tgt) : null;
  if (!t) {
    const d2 = dist2(a.mv.x, a.mv.z, n3.home.x, n3.home.z);
    if (d2 > 0.6) {
      if (d2 > 34) {
        a.mv = newMove(n3.home.x, n3.home.y, n3.home.z);
      } else follow(w2, a, n3.home.x, n3.home.z, false);
    } else {
      a.yaw = dampAngle(a.yaw, n3.home.yaw, 4, dt);
      a.mv.vx = a.mv.vz = 0;
    }
    return;
  }
  n3.t -= dt;
  if (t.st !== OK) {
    n3.tgt = 0;
    n3.mood = 0;
    a.sel = -1;
    return;
  }
  const d = dist2(a.mv.x, a.mv.z, t.mv.x, t.mv.z), yaw = yawTo(a.mv.x, a.mv.z, t.mv.x, t.mv.z);
  a.yaw = dampAngle(a.yaw, yaw, 9, dt);
  a.ay = a.yaw;
  a.pitch = a.ap = Math.atan2(t.mv.y + 1.1 - (a.mv.y + 1.55), d);
  const vis = n3.t > 8;
  if (!vis || d > 16) {
    if (dist2(a.mv.x, a.mv.z, n3.home.x, n3.home.z) < 22) follow(w2, a, n3.fx, n3.fz, true);
  } else {
    I2.mx = Math.sin(w2.t * 0.9 + a.id) > 0 ? 0.6 : -0.6;
    I2.mz = d > 9 ? 0.4 : 0;
    I2.yaw = a.yaw;
    I2.b = 128;
    stepMove(a.mv, I2, w2.col, MOD0);
  }
  if (vis && a.cool <= 0 && Math.abs(wrapAngle(yaw - a.yaw)) < 0.12) {
    const smg = a.inv[0]?.k === "smg";
    a.cool = smg ? w2.rng.chance(0.25) ? 0.8 : 0.11 : 0.42 + w2.rng.next() * 0.2;
    const v = Math.hypot(t.mv.vx, t.mv.vz);
    const ch = clamp((smg ? 0.4 : 0.62) - d * 0.018 - v * 0.035, 0.08, 0.7);
    const hit = w2.rng.chance(ch) && w2.sees(a, t, 40);
    const e = w2.eye(a);
    const s = hit ? 0 : 0.9;
    const h = [t.mv.x + (w2.rng.next() - 0.5) * s * 2, t.mv.y + 1.1 + (w2.rng.next() - 0.3) * s, t.mv.z + (w2.rng.next() - 0.5) * s * 2, hit ? 6 : 0];
    w2.emit({ e: "shot", a: a.id, g: smg ? "smg" : "pistol", x: e.x, y: e.y, z: e.z, h, r: 200 });
    w2.emit({ e: "_gun", id: a.id, x: a.mv.x, z: a.mv.z, l: 90 });
    if (hit) {
      const dx = (t.mv.x - a.mv.x) / (d || 1), dz = (t.mv.z - a.mv.z) / (d || 1);
      if (t.car) {
        const c = w2.cars.get(t.car);
        if (c) w2.hurtCar(c, 14, null);
        if (w2.rng.chance(0.4)) w2.hurt(t, 10, a, "pistol", { dx, dz });
      } else w2.hurt(t, smg ? 9 : 14, a, smg ? "smg" : "pistol", { dx, dz });
    }
  }
}
function follow(w2, a, x, z, run) {
  const ai = a.ai ??= { p: null, t: 0, i: 0 };
  if (w2.t > ai.t) {
    ai.t = w2.t + 1.4;
    ai.p = w2.grid.path(a.mv.x, a.mv.z, x, z, 3e3);
    ai.i = 0;
  }
  const p = ai.p?.[ai.i];
  if (!p) {
    walk(w2, a, x, z, run);
    return;
  }
  if (walk(w2, a, p[0], p[1], run) < 0.6) ai.i++;
  openDoors(w2, a);
}
function openDoors(w2, a) {
  if (w2.tick % 5 !== a.id % 5) return;
  w2.m.doors.forEach((q, i) => {
    if (Math.abs(q.x - a.mv.x) < 1.9 && Math.abs(q.z - a.mv.z) < 1.9 && !w2.doors[i].open && !w2.doors[i].lock) w2.setDoor(i, true);
  });
}
function spawnGuard(w2, x, y, z, tgt) {
  const l = randomLook(w2.rng.int(1, 1e6), true);
  dress2("guard", l);
  const a = w2.addActor("guard", GUARD, "V\xE4rdetransportvakt", l, x, y, z, 0);
  a.npc = nyNpc(x, y, z, 0, -1);
  a.key = "vakt";
  a.inv[0] = mk("pistol", 1, 999);
  a.sel = 0;
  if (tgt) {
    a.npc.tgt = tgt.id;
    a.npc.mood = 2;
    a.npc.t = 12;
    a.npc.fx = tgt.mv.x;
    a.npc.fz = tgt.mv.z;
  }
  return a;
}
function spawnFlyer(w2, x, y, z, fx, fz) {
  const l = randomLook(w2.rng.int(1, 1e6), true);
  const a = w2.addActor("ped", CIV, w2.rng.pick(l.sex ? WOMEN : MEN), l, x, y, z, 0);
  a.npc = nyNpc(x, y, z, 0, -1);
  a.key = "flyer";
  panic(w2, a, fx, fz, 12);
}

// src/shared/sim/kund.ts
var nyLuck = () => ({ n: 0, sum: 0, st: 0, pa: 0, sp: 0, nej: 0, prov: 0, miss: 0 });
var nyKund = () => ({ rykte: 0, nasta: 16, sum: 0, n: 0, sagt: 0, ring: 5, lapp: 0, vem: 0 });
var FART = 2.4;
var SPRING = 5.3;
var POLIS_R = 22;
var GANG = { ...MOD0, speed: 1.15 };
var JAGAD = { ...MOD0, speed: 0.82 };
var PAUS = 0.95;
var FRAM = 1.75;
var KILLAR = ["Nisse", "Robban", "Peppe", "Kenta", "Ludde"];
var TJEJER = ["Jonna", "Cissi", "Tessan", "Mona", "Bibbi"];
var stam = null;
function stamkund(i) {
  if (!stam) {
    stam = [];
    let k = 0, t = 0;
    for (let s = 4100; stam.length < 10; s++) {
      const look = randomLook(s, true);
      if (look.sex ? t >= 5 : k >= 5) continue;
      stam.push({ namn: look.sex ? TJEJER[t++] : KILLAR[k++], look });
    }
  }
  return stam[i % stam.length];
}
var kundPlats = (d, n3) => ut(d, n3 ? 0.3 * (n3 % 2 ? 1 : -1) : 0, PAUS + n3 * 1.05);
var varor = (d) => {
  const o2 = [];
  for (let i = 0; i < KASSA; i++) {
    const q = d.s[i];
    if (q && LUCKA_VAROR[q.k]) o2.push(i);
  }
  return o2;
};
var basVid = (w2, d) => w2.bases.filter((b) => inBase(b, d)).sort((p, q) => dist2(p.x, p.z, d.x, d.z) - dist2(q.x, q.z, d.x, d.z))[0];
var gast = (a) => a.key === "kund" ? a.ai : null;
var kunder = (w2) => {
  const o2 = [];
  for (const a of w2.actors.values()) if (a.key === "kund") o2.push(a);
  return o2;
};
var rykte = (w2, n3) => {
  w2.kund.rykte = clamp(w2.kund.rykte + n3, 0, 1);
};
var civil = (w2, p) => p.look.uni === 4 && !w2.armed(p) && !p.inv[S_VEST] && !(p.car && CARS[w2.cars.get(p.car)?.k ?? ""]?.cop);
function polis(w2, a) {
  let b = null, bl = 1e9;
  for (const p of w2.players(COP)) {
    if (p.st !== OK || civil(w2, p)) continue;
    const l = dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z), R3 = p.car && w2.cars.get(p.car)?.siren ? 48 : POLIS_R;
    if (l < R3 && l < bl && w2.sees(a, p, R3)) {
      b = p;
      bl = l;
    }
  }
  return b && { p: b, l: bl };
}
var ses = (w2, x, y, z, R3) => w2.players().some((p) => {
  const l = dist2(p.mv.x, p.mv.z, x, z);
  if (l < 26) return true;
  if (p.bot || l > R3) return false;
  const e = w2.eye(p);
  return w2.col.los(e.x, e.y, e.z, x, y + 1.3, z);
});
function skicka(w2, d) {
  const [fx, fz] = ut(d, 0, FRAM), v0 = w2.rng.next() * 6.283, slump = 9 + 14 * (d.ku?.miss ?? 0);
  let b = null;
  for (let i = 0; i < 16; i++) for (const r of [46, 60, 76]) {
    const v = v0 + i * 0.3927, x = fx + Math.sin(v) * r, z = fz + Math.cos(v) * r, y = w2.col.height(x, z);
    if (Math.abs(x) > 285 || Math.abs(z) > 285 || y < 0) continue;
    const n3 = Math.max(0, roadEdge(w2.m, x, z)) + r * 0.12 + w2.rng.next() * slump;
    if ((!b || n3 < b.v) && !ses(w2, x, y, z, 110)) b = { x, z, v: n3 };
  }
  const s = b && w2.grid.spot(b.x, b.z, 3);
  if (!s) return 0;
  if (!w2.grid.path(fx, fz, s[0], s[1], 7e3, 2, true) || !w2.grid.full) return -1;
  const p = w2.grid.path(s[0], s[1], fx, fz, 9e3, 2, true);
  if (!p || !w2.grid.full) return -1;
  const S3 = stamkund(w2.kund.vem++), h = w2.grid.h[w2.grid.idx(s[0], s[1])], a = w2.addActor("ped", CIV, S3.namn, S3.look, s[0], h, s[1], yawTo(s[0], s[1], p[0][0], p[0][1]));
  a.key = "kund";
  a.npc = nyNpc(s[0], h, s[1], a.yaw, -1);
  a.ai = { d: d.id, st: 0, p, i: 0, hem: [...p.slice(0, -1).reverse(), s], t: 0, fast: 0, nr: 0, kop: null, klar: false, rakn: false };
  return 1;
}
function stepKunder(w2) {
  const D7 = [];
  for (const d of w2.deps.values()) if (d.k === "saljlucka") D7.push(d);
  const G2 = kunder(w2), K = w2.kund;
  if (!D7.length && !G2.length) return;
  for (const a of G2) {
    const g = gast(a);
    if (a.st === DEAD && !g.rakn) {
      g.rakn = true;
      rykte(w2, -0.3);
      const d = w2.deps.get(g.d), b = d && basVid(w2, d);
      if (b) addEv(w2, b, 8, "kunder");
    }
  }
  const oppna2 = [];
  let fler2 = 2 + Math.round(2 * K.rykte);
  for (const d of D7) {
    const u = d.ku ??= nyLuck(), b = basVid(w2, d), pa = G2.filter((a) => a.st === OK && gast(a).d === d.id && gast(a).st < 3).length, fast = b?.state === "raid" || b?.state === "wait";
    const st = !d.on ? L_STANGD : fast ? L_RAZZIA : !varor(d).length ? L_SLUT : u.sp > w2.t ? L_POLIS : pa ? L_KUNDER : u.nej > w2.t ? L_VAG : L_OPPEN;
    if (st !== u.st || pa !== u.pa) {
      u.st = st;
      u.pa = pa;
      w2.mark("D", d.id);
    }
    if (st === L_OPPEN || st === L_KUNDER) oppna2.push(d);
  }
  if (!oppna2.length) K.nasta = Math.max(K.nasta, 12);
  else if ((K.nasta -= 1) <= 0) {
    for (const a of G2) if (a.st === OK && gast(a).st < 3) fler2--;
    if (fler2 <= 0) K.nasta = 5;
    else {
      const d = w2.rng.pick(oppna2), u = d.ku, r = skicka(w2, d), h = w2.hour;
      if (r > 0) {
        u.miss = 0;
        u.nej = 0;
        K.nasta = lerp(46, 24, K.rykte) * (h >= 17 || h < 3 ? 0.75 : h > 5 && h < 10 ? 1.3 : 1) * (w2.rain > 0.4 ? 1.25 : 1) * w2.rng.range(0.75, 1.25);
      } else if (r < 0 && ++u.miss > 4) {
        u.miss = 0;
        u.nej = w2.t + 26;
        K.nasta = 14;
        w2.saga("luckvag", 90, CRIME, "Kunderna hittar ingen v\xE4g fram till s\xE4ljluckan. \xD6ppna en grind eller l\xE4mna en glipa i muren.", "bad");
      } else K.nasta = r < 0 ? 1 : 3;
    }
  }
  if (K.n && w2.t - K.sagt > 38) {
    K.sagt = w2.t;
    w2.team(CRIME, `S\xE4ljluckan: ${K.n} ${K.n > 1 ? "kunder" : "kund"}, ${kr(K.sum)}`, "money");
    K.n = K.sum = 0;
  }
}
function gaVagen(w2, a, g, run, near4, dt) {
  const q = g.p[g.i];
  if (!q) return true;
  const l = dist2(a.mv.x, a.mv.z, q[0], q[1]);
  if (!near4) {
    const s = (run ? SPRING : FART) * dt;
    a.yaw = yawTo(a.mv.x, a.mv.z, q[0], q[1]);
    a.mv.vx = a.mv.vz = 0;
    if (l <= s) {
      a.mv.x = q[0];
      a.mv.z = q[1];
      g.i++;
    } else {
      a.mv.x += (q[0] - a.mv.x) / l * s;
      a.mv.z += (q[1] - a.mv.z) / l * s;
    }
    const k = w2.grid.idx(a.mv.x, a.mv.z);
    if (k >= 0) {
      w2.grid.cell(k);
      a.mv.y = w2.grid.h[k];
    }
    return g.i >= g.p.length;
  }
  if (walk(w2, a, q[0], q[1], run, true, run ? JAGAD : GANG) < 0.6) g.i++;
  if (Math.hypot(a.mv.vx, a.mv.vz) < 0.4) g.fast += dt;
  else g.fast = Math.max(0, g.fast - dt * 2);
  if (g.fast > 1.6) {
    g.fast = 0;
    const e = g.p[g.p.length - 1], p = w2.grid.path(a.mv.x, a.mv.z, e[0], e[1], 7e3, 2, true);
    if (p && w2.grid.full) {
      g.p = p;
      g.i = 0;
    } else if (g.st < 3) hem2(w2, a, g, true);
    else g.i++;
  }
  return g.i >= g.p.length;
}
function hem2(w2, a, g, sur) {
  if (sur) {
    rykte(w2, -0.06);
    const d = w2.deps.get(g.d);
    w2.saga("lucksur", 70, CRIME, !d ? "En kund kom till en lucka som inte finns kvar" : d.on ? "Kunderna g\xE5r hem tomh\xE4nta. Fyll p\xE5 s\xE4ljluckan!" : "Kunderna m\xF6ts av en st\xE4ngd lucka och g\xE5r hem", "bad");
  }
  g.st = 3;
  g.t = 0;
  g.fast = 0;
  g.i = 0;
  let b = 0, bd = 1e9;
  g.hem.forEach((q, i) => {
    const l = dist2(q[0], q[1], a.mv.x, a.mv.z);
    if (l < bd) {
      bd = l;
      b = i;
    }
  });
  g.p = g.hem.slice(b);
  if (g.p.length > 1 && bd > 1) {
    const [p, q] = [g.p[0], g.p[1]];
    if (dist2(a.mv.x, a.mv.z, q[0], q[1]) < dist2(p[0], p[1], q[0], q[1])) g.p.shift();
  }
}
function fly(w2, a, g) {
  if (g.st < 3) hem2(w2, a, g, false);
  g.st = 4;
  g.t = 0;
  if (w2.rng.chance(0.5)) w2.snd("gasp", a.mv.x, a.mv.y + 1.5, a.mv.z, 22, 0.8);
}
var fore = (w2, g) => {
  let n3 = 0;
  for (const a of w2.actors.values()) {
    const q = gast(a);
    if (q && q !== g && q.d === g.d && a.st === OK && (q.st === 1 || q.st === 2) && q.nr < g.nr) n3++;
  }
  return n3;
};
function stepKund(w2, a, n3, dt, near4) {
  const g = gast(a), d = w2.deps.get(g.d);
  if (n3.mood === 2) {
    n3.mood = 0;
    if (g.st !== 4) fly(w2, a, g);
  }
  g.t += dt;
  if (g.st < 3 && !d) hem2(w2, a, g, true);
  if (w2.tick % 6 === a.id % 6) {
    const q = polis(w2, a);
    if (q) {
      if (g.st < 3) {
        if (d?.ku) d.ku.sp = w2.t + 20;
        rykte(w2, -0.02);
        w2.saga("luckpolis", 60, CRIME, "En kund s\xE5g polis n\xE4ra luckan och v\xE4nde", "bad");
        if (q.l < 10) fly(w2, a, g);
        else hem2(w2, a, g, false);
      } else if (g.st === 3 && g.kop && q.l < 14 && !g.klar) fly(w2, a, g);
    }
    if (g.st < 3 && d?.ku?.st === L_RAZZIA) fly(w2, a, g);
  }
  switch (g.st) {
    case 0: {
      const [x, z] = kundPlats(d, 0);
      if (gaVagen(w2, a, g, false, near4, dt) || dist2(a.mv.x, a.mv.z, x, z) < 3.4) {
        if (g.st !== 0) break;
        g.st = 1;
        g.t = 0;
        g.nr = ++w2.kund.lapp;
      }
      break;
    }
    case 1: {
      const i = fore(w2, g), [x, z] = kundPlats(d, i), l = dist2(a.mv.x, a.mv.z, x, z);
      if (l > 0.28 && g.t < 60) {
        if (near4) walk(w2, a, x, z, false, true, GANG);
        else {
          a.mv.x = x;
          a.mv.z = z;
        }
      }
      if (l < 0.6) {
        a.yaw = dampAngle(a.yaw, yawTo(a.mv.x, a.mv.z, d.x, d.z), 7, dt);
        if (l <= 0.28) a.mv.vx = a.mv.vz = 0;
      }
      if (i === 0 && (l <= 0.28 || l < 0.7 && g.t > 4) && g.t > 0.5 && d.on && varor(d).length) {
        g.st = 2;
        g.t = 0;
        w2.snd("pling", d.x, d.y + 0.2, d.z, 30);
      } else if (g.t > (i ? 40 : 9)) hem2(w2, a, g, true);
      break;
    }
    case 2: {
      a.mv.vx = a.mv.vz = 0;
      a.yaw = dampAngle(a.yaw, yawTo(a.mv.x, a.mv.z, d.x, d.z), 7, dt);
      if (!d.on || !g.kop && !varor(d).length) {
        a.sel = -1;
        g.st = 1;
        g.t = 3;
        break;
      }
      if (g.t > 1 && a.sel < 0) {
        a.inv[0] = mk("dirty", 200);
        a.sel = 0;
      }
      if (g.t > 2.3 && !g.kop) handla(w2, a, g, d);
      if (g.t > 3.2) hem2(w2, a, g, false);
      break;
    }
    default: {
      if (a.sel === 0 && g.t > 8) a.sel = -1;
      if (gaVagen(w2, a, g, g.st === 4 && g.t < 14, near4, dt) || g.t > 12 && g.i > 0) {
        if (!ses(w2, a.mv.x, a.mv.y, a.mv.z, 90)) {
          w2.removeActor(a);
          return;
        }
        if (g.i >= g.p.length) {
          const v = Math.atan2(a.mv.x - (d?.x ?? n3.home.x), a.mv.z - (d?.z ?? n3.home.z)) + w2.rng.range(-0.7, 0.7), s = w2.grid.spot(a.mv.x + Math.sin(v) * 24, a.mv.z + Math.cos(v) * 24, 4), p = s && w2.grid.path(a.mv.x, a.mv.z, s[0], s[1], 3e3, 2, true);
          g.p = p ?? [];
          g.i = 0;
          if (!p) a.mv.vx = a.mv.vz = 0;
        }
      }
    }
  }
}
function handla(w2, a, g, d) {
  const K = w2.kund, i = w2.rng.pick(varor(d)), it = d.s[i], k = it.k, [lo, hi] = LUCKA_VAROR[k], n3 = Math.min(it.n, w2.rng.int(lo, hi)), sum = luckPris(k, K.rykte) * n3, u = d.ku;
  it.n -= n3;
  if (it.n <= 0) d.s[i] = null;
  addTo(d.s, "dirty", sum, void 0, void 0, [KASSA]);
  g.kop = { k, n: n3 };
  a.inv[0] = mk(k, n3);
  a.sel = 0;
  u.n++;
  u.sum += sum;
  K.n++;
  K.sum += sum;
  rykte(w2, 0.02 * (1 - 0.5 * K.rykte));
  w2.mark("D", d.id);
  w2.snd("cash", d.x, d.y + 0.4, d.z, 16);
  w2.sellRest += sum;
  if (w2.sellRest >= 3e3) {
    const p = Math.floor(w2.sellRest / 3e3);
    w2.sellRest -= p * 3e3;
    w2.score(CRIME, p, "Aff\xE4rer i luckan");
  }
  const e = w2.actors.get(d.own);
  if (e?.kind === "pl") e.stats.earn += sum;
  const b = basVid(w2, d);
  if (!b) return;
  addEv(w2, b, 1, "kunder");
  for (const p of w2.players(COP)) if (p.st === OK && sagKopet(w2, p, a)) {
    addEv(w2, b, 5, "kunder");
    w2.toast(p, "Du s\xE5g en kund handla i luckan. (+5 bevis)", "cop");
  }
  if (--K.ring <= 0) {
    K.ring = w2.rng.int(5, 8);
    addEv(w2, b, 3, "tips");
    const v = w2.rng.next() * 6.283, r = 12 + w2.rng.next() * 26;
    w2.team(COP, `Boende undrar vart alla \xE4r p\xE5 v\xE4g i ${w2.place(b.x, b.z)}. Folk kommer d\xE4rifr\xE5n med p\xE5sar.`, "cop", "Sambandscentralen");
    w2.emit({ e: "ping", tm: COP, x: d.x + Math.sin(v) * r, y: d.y, z: d.z + Math.cos(v) * r, k: "tip", r: 48 });
  }
}
function sagKopet(w2, p, a) {
  const q = p.dr ? w2.dron.get(p.dr) : null;
  if (q) return Math.hypot(q.x - a.mv.x, q.y - a.mv.y, q.z - a.mv.z) < 55 && w2.col.los(q.x, q.y - 0.1, q.z, a.mv.x, a.mv.y + 1.5, a.mv.z);
  return dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 70 && w2.facing(p, a.mv.x, a.mv.z, 0.5) && w2.sees(p, a, 70);
}
var pekar = (w2, d, r, fel) => {
  const v = w2.rng.next() * 6.283;
  w2.emit({ e: "ping", tm: COP, x: d.x + Math.sin(v) * fel, y: d.y, z: d.z + Math.cos(v) * fel, k: "tip", r });
};
function visitera(w2, a, b) {
  const g = gast(b), d = g && w2.deps.get(g.d), bas = d && basVid(w2, d);
  if (!g || g.klar) return;
  g.klar = true;
  if (g.kop) {
    const { k, n: n3 } = g.kop, e = bas ? 9 : 0;
    g.kop = null;
    take(b.inv, k, n3);
    b.sel = -1;
    w2.giveOrDrop(a, "evid", 1);
    w2.snd("seize", a.mv.x, a.mv.y + 1, a.mv.z, 16);
    rykte(w2, -0.05);
    if (bas) addEv(w2, bas, e, "kunder");
    if (d) pekar(w2, d, 10, 0);
    w2.toast(a, `${b.name} hade ${n3} \xD7 ${itemName(k).toLowerCase()} p\xE5 sig${d ? ` och pekar ut en lucka i ${w2.place(d.x, d.z)}. (+${e} bevis)` : "."}`, "cop");
    w2.saga("luckvisit", 40, CRIME, "Polisen har stoppat en av era kunder", "bad");
  } else if (d && w2.rng.chance(dist2(d.x, d.z, b.mv.x, b.mv.z) < 30 ? 0.75 : 0.4)) {
    if (bas) addEv(w2, bas, 4, "kunder");
    pekar(w2, d, 40, 24);
    w2.toast(a, `${b.name}: ${w2.rng.pick(["Jag skulle bara k\xF6pa lite\u2026", "Okej, okej. De s\xE4ljer ur ett f\xF6nster.", "Alla g\xE5r ju dit!"])} (+4 bevis)`, "cop");
  } else w2.toast(a, `${b.name}: ${w2.rng.pick(["Jag \xE4r ute och g\xE5r. \xC4r det f\xF6rbjudet?", "Jag plockar svamp.", "Letar efter min hund."])}`, "info");
  hem2(w2, b, g, false);
}
var hyllan = (d) => {
  let v = 0;
  for (const q of d.s) if (q) v |= q.k === "pack" ? 1 : q.k === "weed" ? 2 : q.k === "moon" ? 4 : 8;
  return v;
};
var provPris = (w2, d) => {
  const i = varor(d)[0];
  return i === void 0 ? 0 : luckPris(d.s[i].k, w2.kund.rykte);
};
function provkop(w2, a, d) {
  const i = varor(d)[0], u = d.ku;
  if (i === void 0 || !d.on || !u) {
    w2.toast(a, "Det \xE4r sluts\xE5lt", "info");
    return;
  }
  const pris = provPris(w2, d);
  if (w2.budget < pris) {
    w2.toast(a, "Anslaget r\xE4cker inte", "bad");
    return;
  }
  const it = d.s[i], k = it.k;
  if (--it.n <= 0) d.s[i] = null;
  w2.budget -= pris;
  addTo(d.s, "dirty", pris, void 0, void 0, [KASSA]);
  u.prov = w2.t + 100;
  w2.mark("D", d.id);
  w2.mark("w", 0);
  w2.giveOrDrop(a, "evid", 1);
  w2.snd("cash", d.x, d.y + 0.4, d.z, 12);
  const b = basVid(w2, d);
  if (b) addEv(w2, b, 15, "kunder");
  pekar(w2, d, 10, 0);
  w2.toast(a, `Provk\xF6p: 1 \xD7 ${itemName(k).toLowerCase()} f\xF6r ${kr(pris)}. (+15 bevis)`, "cop");
  if (w2.rng.chance(0.5)) w2.later.push({ t: w2.t + 14 + w2.rng.next() * 12, f: () => w2.team(CRIME, "En av kunderna i luckan st\xE4llde ovanligt m\xE5nga fr\xE5gor\u2026", "bad", "Kontakten") });
}
function ranad(w2, b) {
  const g = gast(b);
  if (!g) return;
  rykte(w2, -0.25);
  g.kop = null;
  b.sel = -1;
  fly(w2, b, g);
  w2.saga("luckran", 30, CRIME, "Ryktet g\xE5r: ni r\xE5nar era egna kunder", "bad");
}

// src/shared/sim/transport.ts
var OWN_TRANSPORT = 14e5;
var RUNWAY = -0.4 - Math.PI / 2;
function transportSpot(m, q) {
  if (q.kind === "boat") return { x: q.x + 4.6, y: WATER_Y, z: q.z - 1.5, yaw: 0 };
  if (q.kind === "train") return { x: q.x, y: 3.4, z: -268, yaw: Math.PI / 2 };
  const x = q.x + Math.sin(RUNWAY) * 5.5, z = q.z + Math.cos(RUNWAY) * 5.5;
  return { x, y: groundHeight(m, x, z) + 0.02, z, yaw: RUNWAY };
}
function transportShapes(m, q) {
  const p = transportSpot(m, q), s = Math.sin(p.yaw), c = Math.cos(p.yaw), own3 = OWN_TRANSPORT + q.id;
  const at = (lz, y0, y1, hx, hz) => boxShape(p.x + s * lz, p.z + c * lz, p.y + y0, p.y + y1, hx, hz, p.yaw, F_SOLID, "metal", own3);
  if (q.kind === "boat") return [at(-0.6, -0.4, 0.34, 1.3, 3.9)];
  if (q.kind === "train") return [at(21, 0, 3.9, 1.45, 6), at(7, 0.3, 3.77, 1.48, 5.5), at(-6.5, 0.3, 3.77, 1.48, 5.5), at(-20, 0.3, 4, 1.3, 5.5)];
  return [at(-0.4, 0.4, 2.3, 0.7, 3.2), at(0.5, 2.48, 2.7, 5.2, 0.75)];
}
var Transports = class {
  constructor(m, col) {
    this.m = m;
    this.col = col;
  }
  m;
  col;
  on = /* @__PURE__ */ new Map();
  /** Ställer dit eller tar bort transporten ur kollisionsvärlden. */
  set(i, here2) {
    const o2 = this.on.get(i);
    if (here2 && !o2) this.on.set(i, transportShapes(this.m, this.m.extracts[i]).map((s) => this.col.add(s)));
    else if (!here2 && o2) {
      for (const s of o2) this.col.remove(s);
      this.on.delete(i);
    }
  }
};

// src/shared/sim/combat.ts
var MATS = ["stone", "wood", "metal", "glass", "dirt", "grass", "flesh", "cloth", "water", "sand"];
function gunSpread(g, ads, speed, cr, air, kick) {
  const b = g.hip + (g.ads - g.hip) * ads;
  const mv = Math.min(1, speed / 6.5) * (0.03 - 0.017 * ads);
  return b * (1 - cr * 0.25) + mv + (air ? 0.05 : 0) + kick * (1 - ads * 0.35);
}
var D5 = { x: 0, y: 0, z: 0 };
function past(a, t) {
  const h = a.hist;
  for (let i = h.length - 5; i >= 0; i -= 5) if (h[i] <= t) {
    const j = i + 5;
    if (j >= h.length) break;
    const k = clamp((t - h[i]) / Math.max(1e-4, h[j] - h[i]), 0, 1);
    return [h[i + 1] + (h[j + 1] - h[i + 1]) * k, h[i + 2] + (h[j + 2] - h[i + 2]) * k, h[i + 3] + (h[j + 3] - h[i + 3]) * k, h[i + 4]];
  }
  return [a.mv.x, a.mv.y, a.mv.z, a.mv.cr];
}
function raySphere(ox, oy, oz, d, x, y, z, r) {
  const px = x - ox, py = y - oy, pz = z - oz, b = px * d.x + py * d.y + pz * d.z;
  if (b < 0) return -1;
  const c = px * px + py * py + pz * pz - b * b;
  if (c > r * r) return -1;
  return b - Math.sqrt(r * r - c);
}
function rayCyl(ox, oy, oz, d, x, y0, y1, z, r) {
  const px = ox - x, pz = oz - z, a = d.x * d.x + d.z * d.z;
  if (a < 1e-8) return -1;
  const b = px * d.x + pz * d.z, c = px * px + pz * pz - r * r, q = b * b - a * c;
  if (q < 0) return -1;
  const t = (-b - Math.sqrt(q)) / a;
  if (t < 0) return -1;
  const y = oy + d.y * t;
  return y >= y0 && y <= y1 ? t : -1;
}
function rayActor(w2, a, ox, oy, oz, d, rt) {
  let [x, y, z, cr] = past(a, rt);
  if (a.car) {
    const e = w2.eye(a);
    x = e.x;
    y = e.y - 1.25;
    z = e.z;
    cr = 0;
    const h = raySphere(ox, oy, oz, d, x, e.y, z, 0.17);
    if (h >= 0) return { t: h, head: true };
    return { t: rayCyl(ox, oy, oz, d, x, e.y - 0.7, e.y - 0.1, z, 0.27), head: false };
  }
  if (a.st === DOWN) return { t: raySphere(ox, oy, oz, d, x, y + 0.3, z, 0.42), head: false };
  if (Math.hypot(x - ox, z - oz) > 400) return { t: -1, head: false };
  const H4 = bodyH(cr);
  const hd = raySphere(ox, oy, oz, d, x + fwdX(a.yaw) * 0.04, y + H4 - 0.15, z + fwdZ(a.yaw) * 0.04, 0.155);
  const to = rayCyl(ox, oy, oz, d, x, y + H4 * 0.45, y + H4 - 0.3, z, 0.27), lg = rayCyl(ox, oy, oz, d, x, y, y + H4 * 0.45, z, 0.21);
  let t = -1, head = false;
  if (to >= 0) t = to;
  if (lg >= 0 && (t < 0 || lg < t)) t = lg;
  if (hd >= 0 && (t < 0 || hd < t + 0.05)) {
    t = hd;
    head = true;
  }
  return { t, head };
}
function matAt(w2, h) {
  return h.shape ? h.shape.mat : h.gang ? "dirt" : h.y < WATER_Y ? "water" : GROUND_SOUND[groundKindAt(w2.m, h.x, h.z)];
}
function shoot(w2, a, k, g, i) {
  const e = w2.eye(a), rt = clamp(i.rt || w2.t, w2.t - 0.4, w2.t);
  const sp = gunSpread(g, a.ads, Math.hypot(a.mv.vx, a.mv.vz), a.mv.cr, !a.mv.gr && !a.car, a.spread);
  const out = [];
  const ig = a.car;
  const taken4 = /* @__PURE__ */ new Map();
  for (let p = 0; p < g.pellets; p++) {
    const an = w2.rng.next() * 6.283, rr = Math.sqrt(w2.rng.next()) * sp;
    dirFrom(i.ay + Math.cos(an) * rr / Math.max(0.3, Math.cos(i.ap)), i.ap + Math.sin(an) * rr, D5);
    let ox = e.x, oy = e.y, oz = e.z, left = g.stun ? 9 : 420, gone = 0, end = null;
    const broke = /* @__PURE__ */ new Set();
    for (let q = 0; q < 6; q++) {
      const h = w2.col.raycast(ox, oy, oz, D5.x, D5.y, D5.z, left, F_SHOT, ig, (s) => !broke.has(s.id));
      if (h && h.shape && h.shape.f & F_GLASS) {
        broke.add(h.shape.id);
        glassHit(w2, h.shape.own, 30, a);
        gone += h.t;
        left -= h.t;
        ox = h.x;
        oy = h.y;
        oz = h.z;
        continue;
      }
      end = h;
      break;
    }
    const tw = gone + (end ? end.t : left);
    let bt = tw, ba = null, bh = false;
    for (const b of w2.actors.values()) {
      if (b === a || b.gone || b.st === DEAD || b.st === JAIL || b.car && b.car === a.car) continue;
      const h = rayActor(w2, b, e.x, e.y, e.z, D5, rt);
      if (h.t >= 0 && h.t < bt + (b.car ? 1.4 : 0) && (!b.car || h.t < bt + 1.4)) {
        bt = Math.min(bt, h.t);
        ba = b;
        bh = h.head;
      }
    }
    let bd = null;
    for (const b of w2.dron.values()) {
      if (b.st === 4 || b.team === a.team) continue;
      const q = dronDa(b, rt), t = raySphere(e.x, e.y, e.z, D5, q.x, q.y, q.z, 0.36);
      if (t >= 0 && t < bt) {
        bt = t;
        bd = b;
      }
    }
    const x = e.x + D5.x * bt, y = e.y + D5.y * bt, z = e.z + D5.z * bt;
    const fall = g.min + (1 - g.min) * clamp(1 - (bt - g.r0) / (g.r1 - g.r0), 0, 1);
    if (bd) {
      hurtDron(w2, bd, g.stun ? 99 : g.dmg * fall, a, k);
      out.push(rd(x), rd(y), rd(z), 2);
    } else if (ba) {
      const v = taken4.get(ba) ?? { d: 0, h: false, dx: D5.x, dz: D5.z };
      v.d += g.dmg * fall * (bh ? g.head : 1);
      v.h ||= bh;
      taken4.set(ba, v);
      out.push(rd(x), rd(y), rd(z), 6);
    } else if (end) {
      const m = matAt(w2, end);
      out.push(rd(x), rd(y), rd(z), MATS.indexOf(m));
      if (end.shape && end.shape.own) hitOwn(w2, end.shape.own, g.bdmg, "bullet", a, x, y, z);
    } else out.push(rd(x), rd(y), rd(z), -1);
  }
  for (const [b, v] of taken4) {
    if (g.stun) {
      if (b.team !== a.team || b.kind !== "pl") {
        b.stun = Math.max(b.stun, g.stun);
        b.act = null;
        w2.snd("zap", b.mv.x, b.mv.y + 1, b.mv.z, 25);
        w2.emit({ e: "hit", to: a.id, d: 4, h: false, k: false, v: b.id });
        w2.emit({ e: "stun", to: b.id, t: g.stun });
        if (b.npc) w2.emit({ e: "_npchurt", v: b.id, by: a.id });
      }
    } else w2.hurt(b, v.d, a, k, { head: v.h, dx: v.dx, dz: v.dz });
  }
  w2.emit({ e: "shot", a: a.id, g: k, x: rd(e.x), y: rd(e.y), z: rd(e.z), h: out, r: g.loud * 2.2, not: a.bot ? void 0 : a.id });
  a.noise = Math.max(a.noise, g.loud);
  a.spread = Math.min(0.09, a.spread + g.kick);
  if (!g.stun) gunfire(w2, a, g.loud);
}
var rd = (v) => Math.round(v * 100) / 100;
function gunfire(w2, a, loud) {
  w2.emit({ e: "_gun", id: a.id, x: a.mv.x, z: a.mv.z, l: loud });
}
function hitOwn(w2, own3, dmg, how, by, x, y, z, tool2 = "") {
  if (own3 >= OWN_TREE) return;
  if (own3 >= OWN_PANE) {
    w2.breakPane(own3 - OWN_PANE);
    return;
  }
  if (own3 >= OWN_DOOR) {
    const i = own3 - OWN_DOOR, d = w2.doors[i], q = w2.m.doors[i];
    if (d.open) return;
    if (q.look === "glass") {
      d.hp -= dmg * 4;
    } else if (q.look === "vault") {
      if (how !== "boom") return;
      d.hp -= dmg * 5;
    } else d.hp -= how === "ram" ? 120 : how === "boom" ? dmg * 3 : q.look === "wood" ? dmg * 1.5 : dmg * 0.2;
    if (d.hp <= 0) {
      d.lock = false;
      w2.setDoor(i, true);
      d.t = w2.t + 60;
      d.hp = q.look === "vault" ? 2e3 : q.look === "steel" || q.look === "bars" ? 500 : 160;
      w2.fx("chips", q.x, q.y + 1.2, q.z, 60, { m: q.look === "glass" ? 3 : q.look === "wood" ? 1 : 2 });
      if (by) w2.emit({ e: "_break", id: by.id, shell: q.shell, x: q.x, z: q.z });
    }
    return;
  }
  const c = w2.cars.get(own3);
  if (c) {
    hurtCarAt(w2, c, how === "boom" ? dmg * 2.2 : how === "bullet" ? dmg * 3 : dmg, by, y);
    return;
  }
  if (w2.pieces.has(own3)) hurtPiece(w2, own3, dmg, how, by, tool2);
  else if (w2.deps.has(own3)) hurtDep(w2, own3, dmg, how, by);
}
function hurtCarAt(w2, c, dmg, by, y) {
  if (y < c.y + 0.42 && dmg < 60 && w2.rng.chance(0.25)) {
    c.flat = true;
    w2.snd("tire", c.x, c.y, c.z, 40);
    w2.mark("V", c.id);
  }
  w2.hurtCar(c, dmg, by);
}
function glassHit(w2, own3, dmg, by) {
  if (own3 >= OWN_PANE && own3 < OWN_TREE) {
    const i = own3 - OWN_PANE;
    w2.breakPane(i);
    w2.emit({ e: "_break", id: by.id, shell: w2.m.panes[i].shell, x: w2.m.panes[i].x, z: w2.m.panes[i].z });
  } else hitOwn(w2, own3, dmg, "bullet", by, 0, 0, 0);
}
function stepWeapon(w2, a, i) {
  const dt = TICK;
  a.cool = Math.max(0, a.cool - dt);
  a.draw = Math.max(0, a.draw - dt);
  a.spread = Math.max(0, a.spread - dt * (0.055 + a.spread * 3.2));
  const it = held(a), k = it?.k ?? "", g = GUNS[k];
  const can2 = a.st === OK && a.stun <= 0 && !a.hands && a.draw <= 0 && !a.act && !a.emote && a.mv.lad <= 0;
  a.ads = clamp(a.ads + (g && can2 && (i.b & B_AIM) !== 0 && a.rel <= 0 ? dt / g.adsT : -dt / (g?.adsT ?? 0.2)), 0, 1);
  if (a.swing > 0) {
    a.swing -= dt;
    if (a.swing <= 0) {
      meleeHit(w2, a, i);
    }
  }
  if (!can2) {
    if (a.st !== OK) a.rel = 0;
    return;
  }
  const fire = (i.b & B_FIRE) !== 0, fresh = fire && !(a.pb & B_FIRE);
  if (a.car && a.seat === 0) return;
  if (g && it) {
    if (a.rel > 0) {
      a.rel -= dt;
      if (g.shell && fresh && (it.d ?? 0) > 0) {
        a.rel = 0;
      } else if (a.rel <= 0) {
        a.rel = 0;
        const need = g.mag - (it.d ?? 0);
        const n3 = take(a.inv, g.ammo, g.shell ? Math.min(1, need) : need);
        it.d = (it.d ?? 0) + n3;
        if (g.shell && it.d < g.mag && count(a.inv, g.ammo) > 0) startReload(w2, a, g, k);
      }
      return;
    }
    if (i.b & B_RELOAD && (it.d ?? 0) < g.mag) {
      if (count(a.inv, g.ammo) > 0) startReload(w2, a, g, k);
      return;
    }
    if (!(g.auto ? fire : fresh) || a.cool > 0) return;
    if ((it.d ?? 0) <= 0) {
      if (count(a.inv, g.ammo) > 0) startReload(w2, a, g, k);
      else {
        if (fresh) {
          w2.snd("dry", a.mv.x, a.mv.y + 1.4, a.mv.z, 6);
        }
        a.cool = 0.25;
      }
      return;
    }
    it.d = (it.d ?? 0) - 1;
    a.cool = 60 / g.rpm;
    shoot(w2, a, k, g, i);
    if (a.protect > 0) a.protect = 0;
    return;
  }
  a.rel = 0;
  const cat = ITEMS[k]?.cat;
  if (cat === "med") {
    if (fresh) startHeal(w2, a, k);
    return;
  }
  if (cat === "throw") {
    if (a.mv.tn) {
      if (fresh) w2.toast(a, "F\xF6r tr\xE5ngt f\xF6r att kasta", "bad");
      return;
    }
    if (fresh && a.cool <= 0 && it) {
      a.cool = 0.9;
      throwIt(w2, a, k, i);
      it.n--;
      if (it.n <= 0) a.inv[a.sel] = null;
    }
    return;
  }
  if (k === "drone") {
    if (fresh && a.cool <= 0) {
      a.cool = 0.5;
      startaDron(w2, a);
    }
    return;
  }
  if (k === "radio") {
    if (fresh && a.cool <= 0) {
      a.cool = 0.8;
      jamma(w2, a);
    }
    return;
  }
  if (k === "can") {
    if (fire && a.cool <= 0) {
      a.cool = 0.12;
      waterCan(w2, a, it);
    }
    return;
  }
  if (k === "plan" || k === "wire" || k === "rortang" || k === "scanner" || DEPLOY[k] || k === "pickset" || k === "drill" || k === "cuffs") return;
  if (a.car) return;
  const m = MELEE[k] ?? MELEE[""];
  if (fire && a.cool <= 0 && a.swing <= 0) {
    a.cool = m.rate;
    a.swing = m.rate * 0.42;
    a.swingK = k;
    w2.emit({ e: "anim", a: a.id, k: "swing", x: a.mv.x, z: a.mv.z, r: 80, not: a.bot ? void 0 : a.id });
    a.noise = Math.max(a.noise, 14);
  }
}
function startReload(w2, a, g, k) {
  a.rel = g.reload;
  w2.emit({ e: "anim", a: a.id, k: "reload", d: g.reload, x: a.mv.x, z: a.mv.z, r: 60 });
  w2.snd("reload_" + (g.shell ? "shell" : k), a.mv.x, a.mv.y + 1.2, a.mv.z, 14);
}
var TREE_WOOD = 260;
var ROCK_AMT = 260;
var SCRAP_AMT = 130;
var SNETT = [0, 0.12, -0.12, 0.25, -0.25, 0.38, -0.38];
var D22 = { x: 0, y: 0, z: 0 };
function meleeHit(w2, a, i) {
  const k = heldK(a) === a.swingK ? a.swingK : "";
  const m = MELEE[k] ?? MELEE[""];
  const e = w2.eye(a);
  dirFrom(i.ay, i.ap, D5);
  let h = w2.col.raycast(e.x, e.y, e.z, D5.x, D5.y, D5.z, m.reach + 0.35, F_SHOT);
  let tw = h ? h.t : m.reach + 0.35, best = null, bh = false;
  for (const b of w2.actors.values()) {
    if (b === a || b.gone || b.car || b.st === DEAD || b.st === JAIL || a.team !== CIV && b.team === a.team) continue;
    const dx = b.mv.x - a.mv.x, dz = b.mv.z - a.mv.z, d = Math.hypot(dx, dz);
    if (d > m.reach + 0.25 || Math.abs(b.mv.y - a.mv.y) > 1.4) continue;
    const an = Math.abs(wrapAngle(Math.atan2(-dx, -dz) - i.ay));
    if (an > (d < 0.9 ? 1.1 : 0.55) || d - 0.3 > tw) continue;
    if (!best || d < tw) {
      best = b;
      tw = Math.max(0, d - 0.3);
      bh = Math.abs(e.y + D5.y * d - (b.mv.y + bodyH(b.mv.cr) - 0.15)) < 0.22 && an < 0.22;
    }
  }
  if (best) {
    const back = Math.abs(wrapAngle(best.yaw - a.yaw)) < 0.9;
    w2.hurt(best, m.dmg * (bh ? 1.35 : 1) * (k === "knife" && back ? 2.4 : 1), a, k || "fist", { head: bh, dx: D5.x, dz: D5.z });
    if (m.stun) best.stun = Math.max(best.stun, m.stun);
    w2.snd("hit_" + m.snd, best.mv.x, best.mv.y + 1.2, best.mv.z, 24);
    w2.fx("blood", best.mv.x, best.mv.y + 1.2, best.mv.z, 40, { dx: D5.x, dz: D5.z });
    return;
  }
  for (const d of w2.dron.values()) if (d.st !== 4 && d.team !== a.team && Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z) < m.reach + 0.5) {
    const t = raySphere(e.x, e.y, e.z, D5, d.x, d.y, d.z, 0.55);
    if (t >= 0 && t < tw + 0.5) {
      hurtDron(w2, d, m.dmg, a, k || "fist");
      w2.snd("hit_metal", d.x, d.y, d.z, 26);
      return;
    }
  }
  if (h?.gang) {
    if (h.front) {
      grav(w2, a, h, k);
      return;
    }
    w2.snd("hit_dirt", h.x, h.y, h.z, 14);
    w2.fx("jord", h.x, h.y, h.z, 24, { dx: h.nx, dz: h.nz });
    return;
  }
  if (a.mv.tn) {
    w2.snd("whoosh", a.mv.x, a.mv.y + 1.2, a.mv.z, 10, 1, a.bot ? void 0 : a.id);
    return;
  }
  for (const s of w2.m.scraps) {
    const nd = w2.scraps.get(s.id);
    if (nd && nd.left <= 0) continue;
    const px = e.x + D5.x * Math.min(tw, 1.9), pz = e.z + D5.z * Math.min(tw, 1.9);
    if (Math.hypot(s.x - px, s.z - pz) > 1.05 && Math.hypot(s.x - a.mv.x, s.z - a.mv.z) > 1) continue;
    if (Math.abs(s.y - a.mv.y) > 1.5) continue;
    const n3 = nd ?? { left: SCRAP_AMT, t: 0 };
    const amt = Math.min(n3.left, m.metal ? Math.round(m.metal * 0.9) + 6 : 5);
    n3.left -= amt;
    w2.scraps.set(s.id, n3);
    w2.giveOrDrop(a, "metal", amt);
    if (w2.rng.chance(0.4)) w2.giveOrDrop(a, "tech", w2.rng.int(1, 2));
    w2.snd("hit_metal", s.x, s.y + 0.4, s.z, 30);
    w2.fx("chips", s.x, s.y + 0.4, s.z, 40, { m: 2 });
    if (n3.left <= 0) {
      n3.t = w2.t + 260;
    }
    w2.mark("k", s.id);
    return;
  }
  if (!h?.shape && (m.wood || m.stone || m.metal)) for (const o2 of SNETT) {
    dirFrom(i.ay + o2, clamp(i.ap, -0.5, 0.35), D22);
    const q = w2.col.raycast(e.x, e.y, e.z, D22.x, D22.y, D22.z, m.reach + 0.35, F_SHOT), own4 = q?.shape?.own ?? 0;
    if (q && (m.wood && own4 >= OWN_TREE && own4 < OWN_ROCK || (m.stone || m.metal) && own4 >= OWN_ROCK && own4 < OWN_LOS)) {
      h = q;
      break;
    }
  }
  if (!h) {
    w2.snd("whoosh", a.mv.x, a.mv.y + 1.2, a.mv.z, 10, 1, a.bot ? void 0 : a.id);
    return;
  }
  const mt = matAt(w2, h), own3 = h.shape?.own ?? 0;
  const hx = h.x + h.nx * 0.05, hz = h.z + h.nz * 0.05;
  if (own3 >= OWN_TREE && own3 < OWN_ROCK && m.wood) {
    const id = own3 - OWN_TREE, n3 = w2.trees.get(id) ?? { left: TREE_WOOD, t: 0 };
    const amt = Math.min(n3.left, m.wood);
    n3.left -= amt;
    w2.trees.set(id, n3);
    w2.giveOrDrop(a, "wood", amt);
    w2.snd("chop", h.x, h.y, h.z, 45);
    w2.fx("chips", hx, h.y, hz, 45, { m: 1, dx: h.nx, dz: h.nz });
    if (n3.left <= 0) {
      n3.t = w2.t + 420;
      const s = w2.sol.trees.get(id);
      if (s) {
        w2.col.remove(s);
        w2.grid.dirty(s.x, s.z, 2);
      }
      w2.fx("treefall", h.shape.x, h.y, h.shape.z, 140, { id, yaw: a.yaw });
      w2.snd("treefall", h.x, h.y, h.z, 80);
      w2.mark("t", id);
    }
    return;
  }
  if (own3 >= OWN_ROCK && own3 < OWN_LOS && (m.stone || m.metal)) {
    const id = own3 - OWN_ROCK, r = w2.m.rocks.find((q) => q.id === id);
    const n3 = w2.rocks.get(id) ?? { left: Math.round(ROCK_AMT * (r?.s ?? 1)), t: 0 };
    const amt = Math.min(n3.left, r?.k === "metal" ? m.metal : m.stone);
    n3.left -= amt;
    w2.rocks.set(id, n3);
    if (amt > 0) w2.giveOrDrop(a, r?.k === "metal" ? "metal" : "stone", amt);
    w2.snd("mine", h.x, h.y, h.z, 45);
    w2.fx("chips", hx, h.y, hz, 45, { m: r?.k === "metal" ? 2 : 0, dx: h.nx, dz: h.nz });
    if (n3.left <= 0) {
      n3.t = w2.t + 420;
      const s = w2.sol.rocks.get(id);
      if (s) {
        w2.col.remove(s);
        w2.grid.dirty(s.x, s.z, 3);
      }
      w2.snd("rockbreak", h.x, h.y, h.z, 60);
      w2.fx("dust", h.x, h.y, h.z, 60);
      w2.mark("r", id);
    }
    return;
  }
  w2.snd(k === "ram" ? "ram" : "hit_" + mt, h.x, h.y, h.z, k === "ram" ? 70 : 28);
  w2.fx("chips", hx, h.y, hz, 40, { m: MATS.indexOf(mt), dx: h.nx, dz: h.nz });
  if (own3) hitOwn(w2, own3, k === "ram" ? 60 : m.dmg * 0.35, k === "ram" ? "ram" : "melee", a, h.x, h.y, h.z, k);
}
function throwIt(w2, a, k, i) {
  const e = w2.eye(a);
  dirFrom(i.ay, clamp(i.ap + 0.12, -1.5, 1.5), D5);
  const v = k === "charge" ? 8 : 17;
  w2.thrown.push({ id: w2.id(), k, x: e.x + D5.x * 0.4, y: e.y + D5.y * 0.4 - 0.1, z: e.z + D5.z * 0.4, vx: D5.x * v + a.mv.vx * 0.5, vy: D5.y * v + 1.2, vz: D5.z * v + a.mv.vz * 0.5, t: k === "flash" ? 1.6 : k === "smoke" ? 1.8 : k === "charge" ? 7 : 9, own: a.id, stuck: 0, team: a.team });
  w2.emit({ e: "anim", a: a.id, k: "throw", x: a.mv.x, z: a.mv.z, r: 60 });
  a.protect = 0;
}
function stepThrown(w2, dt) {
  for (let q = w2.thrown.length - 1; q >= 0; q--) {
    const o2 = w2.thrown[q];
    o2.t -= dt;
    if (o2.k === "charge" && o2.stuck && Math.floor(o2.t * (o2.t < 2 ? 4 : 1.5)) !== Math.floor((o2.t + dt) * (o2.t < 2 ? 4 : 1.5))) w2.snd("beep", o2.x, o2.y, o2.z, 30);
    let boom = o2.t <= 0;
    if (!o2.stuck) {
      o2.vy -= 14 * dt;
      const l = Math.hypot(o2.vx, o2.vy, o2.vz), s = l * dt;
      if (s > 1e-4) {
        const h = w2.col.raycast(o2.x, o2.y, o2.z, o2.vx / l, o2.vy / l, o2.vz / l, s + 0.06, F_SHOT);
        if (h) {
          if (h.shape && h.shape.f & F_GLASS) {
            hitOwn(w2, h.shape.own, 60, "bullet", w2.actors.get(o2.own) ?? null, h.x, h.y, h.z);
            o2.vx *= 0.7;
            o2.vz *= 0.7;
            continue;
          }
          o2.x = h.x + h.nx * 0.07;
          o2.y = h.y + h.ny * 0.07;
          o2.z = h.z + h.nz * 0.07;
          if (o2.k === "molotov") boom = true;
          else if (o2.k === "charge") {
            o2.stuck = h.shape && !(h.shape.f & F_LOS) && h.shape.own || -1;
            o2.t = 6;
            w2.snd("stick", o2.x, o2.y, o2.z, 20);
            const by2 = w2.actors.get(o2.own);
            if (by2) w2.toast(by2, "Laddning satt! Sex sekunder!", "crime");
          } else {
            const d = o2.vx * h.nx + o2.vy * h.ny + o2.vz * h.nz;
            o2.vx = (o2.vx - 1.45 * d * h.nx) * 0.62;
            o2.vy = (o2.vy - 1.45 * d * h.ny) * 0.62;
            o2.vz = (o2.vz - 1.45 * d * h.nz) * 0.62;
            if (l > 2) w2.snd("clink", o2.x, o2.y, o2.z, 18);
            if (Math.hypot(o2.vx, o2.vy, o2.vz) < 0.7 && h.ny > 0.5) o2.stuck = -1;
          }
        } else {
          o2.x += o2.vx * dt;
          o2.y += o2.vy * dt;
          o2.z += o2.vz * dt;
        }
      }
      if (o2.y < WATER_Y - 1) {
        w2.thrown.splice(q, 1);
        continue;
      }
    }
    if (!boom) continue;
    w2.thrown.splice(q, 1);
    const by = w2.actors.get(o2.own) ?? null;
    if (o2.k === "flash") {
      w2.fx("flash", o2.x, o2.y, o2.z, 90);
      w2.snd("flashbang", o2.x, o2.y, o2.z, 160);
      for (const a of w2.actors.values()) {
        if (a.gone || a.st !== OK) continue;
        const e = w2.eye(a), d = Math.hypot(e.x - o2.x, e.y - o2.y, e.z - o2.z);
        if (d > 17 || !w2.col.los(e.x, e.y, e.z, o2.x, o2.y + 0.15, o2.z)) continue;
        const f = w2.facing(a, o2.x, o2.z, 0.1) ? 1 : 0.35;
        a.flash = Math.max(a.flash, 4.6 * f * (1 - d / 24));
        if (f === 1 && d < 9) a.stun = Math.max(a.stun, a.bot || a.npc ? 2 : 0.25);
        a.spread = 0.08;
        w2.emit({ e: "flashed", to: a.id, t: a.flash });
      }
    } else if (o2.k === "smoke") {
      w2.smokes.push({ id: o2.id, x: o2.x, y: o2.y, z: o2.z, t: 0 });
      w2.snd("smoke", o2.x, o2.y, o2.z, 40);
    } else if (o2.k === "molotov") {
      w2.snd("glass", o2.x, o2.y, o2.z, 50);
      w2.snd("fire", o2.x, o2.y, o2.z, 40);
      w2.fires.push({ id: o2.id, x: o2.x, y: w2.col.ground(o2.x, o2.z, 0.1, o2.y + 0.4).y, z: o2.z, t: 10, own: o2.own, r: 2.5 });
    } else explode(w2, o2.x, o2.y, o2.z, by, 1, o2.stuck);
  }
  for (const s of w2.smokes) s.t += dt;
  if (w2.smokes.length && w2.smokes[0].t > 17) w2.smokes.shift();
}
function explode(w2, x, y, z, by, pow, stuck = 0) {
  w2.fx("boom", x, y, z, 320, { p: pow });
  w2.snd("boom", x, y, z, 380);
  const R3 = 5.2 * pow;
  const team = by?.team ?? 0;
  for (const a of [...w2.actors.values()]) {
    if (a.gone || a.st === DEAD || a.st === JAIL) continue;
    const e = w2.eye(a), d = Math.hypot(e.x - x, e.y - 0.5 - y, e.z - z);
    if (d > R3) continue;
    const cover = w2.col.los(e.x, e.y - 0.3, e.z, x, y + 0.25, z) ? 1 : 0.25;
    w2.hurt(a, 150 * pow * (1 - d / R3) * cover, a.team === team && by !== a ? null : by, "charge", { dx: a.mv.x - x, dz: a.mv.z - z });
    a.stun = Math.max(a.stun, 0.6 * cover);
    if (!a.car) {
      const l = Math.hypot(a.mv.x - x, a.mv.z - z) || 1;
      a.mv.vx += (a.mv.x - x) / l * 7 * cover;
      a.mv.vz += (a.mv.z - z) / l * 7 * cover;
      a.mv.vy = 3 * cover;
      a.mv.gr = false;
    }
  }
  for (const d of [...w2.dron.values()]) if (Math.hypot(d.x - x, d.y - y, d.z - z) < R3 + 1) hurtDron(w2, d, 90, null, "charge");
  if (stuck > 0) hitOwn(w2, stuck, 560 * pow, "boom", by, x, y, z);
  const seen = /* @__PURE__ */ new Set([stuck]);
  for (const s of w2.col.query(x - 3.2, z - 3.2, x + 3.2, z + 3.2, [])) {
    if (!s.own || seen.has(s.own)) continue;
    const d = Math.max(0, Math.hypot(s.x - x, s.z - z) - Math.min(s.hx, s.hz) * 0.7);
    if (d > 3 || s.y0 > y + 2.6 || s.y1 < y - 1.6) continue;
    seen.add(s.own);
    if (s.f & F_LOS) {
      const i = s.own - OWN_LOS, l = Math.hypot(s.x - x, s.z - z) || 1, v = 11 * pow * (1 - d / 5) / (1 + 7 * w2.col.losa.get(i).m);
      w2.falla(i, (s.x - x) / l * v, v * 0.65, (s.z - z) / l * v, null);
      continue;
    }
    hitOwn(w2, s.own, 240 * pow * (1 - d / 3.4), "boom", by, x, y, z);
  }
  for (const d of [...w2.deps.values()]) if (!seen.has(d.id) && Math.hypot(d.x - x, d.y - y, d.z - z) < 2.8) hurtDep(w2, d.id, 240 * pow, "boom", by);
  for (const [i, q] of w2.m.doors.entries()) if (Math.hypot(q.x - x, q.z - z) < 2.6 && Math.abs(q.y + 1.2 - y) < 2.5 && !seen.has(OWN_DOOR + i)) hitOwn(w2, OWN_DOOR + i, 700, "boom", by, x, y, z);
  w2.emit({ e: "_boom", x, y, z, id: by?.id ?? 0 });
  if (by) gunfire(w2, by, 200);
}
function stepFires(w2, dt) {
  for (let q = w2.fires.length - 1; q >= 0; q--) {
    const f = w2.fires[q];
    f.t -= dt * (1 + w2.rain * 0.6);
    if (f.t <= 0) {
      w2.fires.splice(q, 1);
      continue;
    }
    if (w2.tick % 6) continue;
    const by = w2.actors.get(f.own) ?? null;
    for (const a of [...w2.actors.values()]) if (!a.gone && !a.car && Math.hypot(a.mv.x - f.x, a.mv.z - f.z) < f.r && Math.abs(a.mv.y - f.y) < 1.6) w2.hurt(a, 3.4, by === a || !by || by.team !== a.team ? by : null, "fire", { raw: true });
    for (const p of [...w2.pieces.values()]) if (p.g <= 1 && Math.hypot(p.x - f.x, p.z - f.z) < f.r + 1.2 && Math.abs(p.y - f.y) < 3) hurtPiece(w2, p.id, 3, "fire", by, "");
    for (const d of [...w2.deps.values()]) if (Math.hypot(d.x - f.x, d.z - f.z) < f.r + 0.3 && Math.abs(d.y - f.y) < 2) hurtDep(w2, d.id, 4, "fire", by);
  }
}

// src/shared/sim/botgang.ts
var bit = (A) => A ? 1 : 2;
var styr = (b, g, k, run = false) => {
  const u = g.sida(b.a.mv.x, b.a.mv.z) * 0.9;
  b.go(g.ux * k + g.uz * u, g.uz * k - g.ux * u, run);
};
var har = (b, g) => g.langs(b.a.mv.x, b.a.mv.z);
function* langs(b, s, r = 0.6, o2 = {}) {
  const { w: w2, a } = b, g = gangHos(w2, a);
  if (!g) return false;
  const mal = Math.min(g.L - SCHAKT - 0.4, Math.max(SCHAKT + 0.4, s)), end = w2.t + 5 + Math.abs(har(b, g) - mal) / 2.5;
  while (a.mv.tn === g.id && a.st === OK && w2.t < end) {
    if (a.mv.lad === 2) {
      yield;
      continue;
    }
    const q = har(b, g), d = mal - q;
    if (a.mv.lad <= 0 && Math.abs(d) <= r) return true;
    if (o2.stop?.()) return false;
    const [lo, hi] = g.oppen(q), k = d > 0 ? 1 : -1;
    if (k > 0 ? q > hi - 0.6 : q < lo + 0.6) return false;
    styr(b, g, k, !!o2.run);
    o2.tick?.();
    yield;
  }
  return false;
}
function* uppUr(b, A, o2 = {}) {
  const { w: w2, a } = b, g = gangHos(w2, a);
  if (!g) return true;
  const end = w2.t + 8 + (A ? har(b, g) : g.L - har(b, g)) / 2.5;
  while (a.mv.tn === g.id && a.st === OK) {
    const [lo, hi] = g.oppen(har(b, g));
    if (w2.t > end || (A ? lo > 0 : hi < g.L) || gangLas(w2, a) & bit(A) || a.mv.lad <= 0 && o2.stop?.()) return false;
    styr(b, g, A ? -1 : 1, !!o2.run);
    o2.tick?.();
    yield;
  }
  while (a.mv.mt > 0 && a.st === OK) yield;
  return !a.mv.tn && a.st === OK;
}
var oppna = (b, g) => {
  const [lo, hi] = g.oppen(har(b, g)), las = gangLas(b.w, b.a);
  return [lo < 0 && !(las & 1), hi > g.L && !(las & 2)];
};
function* upp2(b, x, z, o2 = {}) {
  const { w: w2, a } = b;
  for (let n3 = 0; n3 < 3; n3++) {
    const g = gangHos(w2, a);
    if (!g) return true;
    const s = har(b, g), ok = oppna(b, g), l = [{ A: true, d: s + dist2(g.ax, g.az, x, z) }, { A: false, d: g.L - s + dist2(g.bx, g.bz, x, z) }].filter((q) => ok[q.A ? 0 : 1]).sort((p, q) => p.d - q.d);
    for (const q of l) {
      if (yield* uppUr(b, q.A, o2)) return true;
      if (a.st !== OK || o2.stop?.()) return false;
    }
    yield;
  }
  return !a.mv.tn;
}
var min = (b, d) => !!d && (b.a.team === COP ? !!d.hitt : d.team === b.a.team);
function* nerI(b, g, A, o2 = {}) {
  const { w: w2, a } = b, d = andar(w2, g)[A ? 0 : 1];
  if (!min(b, d)) return false;
  if (a.mv.tn === g.id) return true;
  if (heldK(a) === "ram") {
    const e = w2.t + 1.5;
    while (!b.hold(b.n("baton") ? "baton" : "cuffs") && w2.t < e) yield;
  }
  return (yield* b.use("tunnel", d.id, d.x, d.y + 0.1, d.z, 2.1, { own: d.id, tick: o2.tick })) && a.mv.tn === g.id;
}
function* tillI(b, g, x, z, r, o2 = {}) {
  const { w: w2, a } = b, s = g.langs(x, z);
  if (a.mv.tn && a.mv.tn !== g.id && !(yield* upp2(b, x, z, o2))) return false;
  if (a.mv.tn !== g.id) {
    const [lo, hi] = g.oppen(s), l = [{ A: true, ok: lo < 0 }, { A: false, ok: hi > g.L }].filter((q) => q.ok && min(b, andar(w2, g)[q.A ? 0 : 1])).sort((p, q) => b.dist(p.A ? g.ax : g.bx, p.A ? g.az : g.bz) - b.dist(q.A ? g.ax : g.bx, q.A ? g.az : g.bz));
    let nere = false;
    for (const q of l) if (yield* nerI(b, g, q.A, o2)) {
      nere = true;
      break;
    }
    if (!nere) return false;
  }
  return Math.abs(har(b, g) - s) <= r || (yield* langs(b, s, Math.max(0.5, r * 0.6), o2));
}
function flyktvag(b, max = 45) {
  const { w: w2, a } = b;
  let o2 = null, bs = max;
  if (a.team === COP || a.car || a.mv.tn) return null;
  const hot = b.vis || w2.t - b.seen < 12;
  for (const g of w2.col.gangar) {
    if (!g.klar || b.shunned("gang" + g.id)) continue;
    const [p, q] = andar(w2, g);
    if (!p || !q || p.team !== a.team) continue;
    for (const A of [true, false]) {
      const d = A ? p : q, e = A ? q : p, l = b.dist(d.x, d.z) + Math.abs(d.y - a.mv.y) * 1.5;
      if (l > 6 && hot && dist2(d.x, d.z, b.fx, b.fz) < l + 2) continue;
      if (w2.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, e.x, e.z) < 12 && b.dist(e.x, e.z) < 60 && e.hitt)) continue;
      const s = l + (d.hitt ? 8 : 0) + (e.hitt ? 14 : 0);
      if (s < bs) {
        bs = s;
        o2 = { g, A };
      }
    }
  }
  return o2;
}
function* genom(b, v) {
  const { w: w2 } = b, d = andar(w2, v.g)[v.A ? 1 : 0];
  if (!(yield* nerI(b, v.g, v.A))) {
    b.shun("gang" + v.g.id, 25);
    return false;
  }
  if (!(yield* uppUr(b, !v.A, { run: true }))) return false;
  if (d) b.say(`Jag \xE4r ute p\xE5 andra sidan, vid ${w2.place(d.x, d.z)}.`, 40, "good");
  return true;
}
function* undan(b) {
  const { w: w2, a } = b, g = gangHos(w2, a);
  if (!g) return true;
  const s = har(b, g), nere = w2.col.gangVid(b.fx, b.fy + 0.6, b.fz) === g, ok = oppna(b, g);
  let A = nere ? s < g.langs(b.fx, b.fz) : dist2(g.ax, g.az, b.fx, b.fz) > dist2(g.bx, g.bz, b.fx, b.fz);
  if (!ok[A ? 0 : 1]) A = !A;
  if (yield* uppUr(b, A, { run: true })) return true;
  yield;
  return false;
}
function* foljNere(b, p) {
  const { w: w2, a } = b, P2 = gangHos(w2, p), g = gangHos(w2, a);
  if (g && P2 !== g) return yield* upp2(b, p.mv.x, p.mv.z, { stop: () => p.mv.tn === g.id });
  if (!P2) return true;
  const s = P2.langs(p.mv.x, p.mv.z);
  if (!g) {
    const A = P2.oppen(s)[0] < 0;
    return (yield* nerI(b, P2, A)) || P2.klar && (yield* nerI(b, P2, !A));
  }
  const d = Math.abs(har(b, g) - s);
  if (d > 2.6) return yield* langs(b, s, 2.1, { run: d > 7, stop: () => p.mv.tn !== g.id });
  b.lookAt(p.mv.x, p.mv.y + 1.4, p.mv.z, 3);
  yield;
  return true;
}
var VERKTYG = ["pick", "ram", "crowbar", "rock", "axe", "hammer"];
function ofardig(b, max = 400) {
  const { w: w2, a } = b;
  let o2 = null, bs = max;
  for (const g of w2.col.gangar) {
    if (g.klar || w2.deps.get(g.id)?.team !== a.team) continue;
    const d = Math.min(b.dist(g.ax, g.az), b.dist(g.bx, g.bz));
    if (d < bs) {
      bs = d;
      o2 = g;
    }
  }
  return o2;
}
function* grava(b, g) {
  const { w: w2, a } = b, mitt = () => (g.da + g.L - g.db) / 2, sida = (q) => g.langs(q.mv.x, q.mv.z) < mitt(), T2 = VERKTYG.find((k) => b.n(k));
  if (!T2) return false;
  if (a.mv.tn && a.mv.tn !== g.id && !(yield* upp2(b, g.ax, g.az))) return false;
  if (!a.mv.tn) {
    const upptagen = (A) => [...w2.actors.values()].some((q) => q !== a && q.mv.tn === g.id && sida(q) === A), l = [true, false].map((A) => ({ A, d: b.dist(A ? g.ax : g.bx, A ? g.az : g.bz) + (upptagen(A) ? 200 : 0) })).sort((p, q) => p.d - q.d);
    let nere = false;
    for (const q of l) {
      if (b.dist(q.A ? g.ax : g.bx, q.A ? g.az : g.bz) > 60) yield* b.travel(q.A ? g.ax : g.bx, q.A ? g.az : g.bz, 6);
      if (yield* nerI(b, g, q.A)) {
        nere = true;
        break;
      }
    }
    if (!nere) return false;
  }
  const end = w2.t + 30 + (g.L - g.da - g.db) * (T2 === "pick" ? 4 : 9);
  while (!g.klar && a.st === OK && a.mv.tn === g.id && w2.t < end) {
    const A = sida(a), f = A ? g.da : g.L - g.db, k = A ? 1 : -1;
    if (a.mv.lad > 0 || Math.abs(f - har(b, g)) > 1.2) {
      styr(b, g, k);
      yield;
      continue;
    }
    const y = Math.atan2(-g.ux * k, -g.uz * k);
    b.look(y, -0.12 + 0.1 * Math.sin(w2.t * 0.9), 6);
    if (b.hold(T2) && Math.abs(Math.sin((a.yaw - y) / 2)) < 0.14) b.i.b |= B_FIRE;
    yield;
  }
  return g.klar;
}
function hal(b) {
  const { w: w2, a } = b;
  if (a.team !== COP || a.mv.tn || a.car || b.vis || b.shunned("hal")) return null;
  for (const g of w2.col.gangar) {
    const p = andar(w2, g);
    for (const i of [0, 1]) {
      const d = p[i];
      if (d?.hitt && (d.on || w2.t - d.t < 14) && dist2(d.x, d.z, b.fx, b.fz) < 7 && b.dist(d.x, d.z) < 45) return { g, A: i === 0 };
    }
  }
  return null;
}
function* jagaNere(b, q) {
  const { w: w2, a } = b;
  let g = gangHos(w2, a);
  if (!g) {
    const h = hal(b);
    if (!h) return false;
    b.say("Den misst\xE4nkte f\xF6rsvann ner i en tunnel! Jag f\xF6ljer efter.", 30, "cop");
    const T2 = b.seen;
    if (!(yield* nerI(b, h.g, h.A))) {
      b.shun("hal", 12);
      return false;
    }
    b.seen = Math.max(T2, w2.t - 2);
    b.mem.hall = h.A ? 1 : -1;
    g = h.g;
  }
  if (b.vis && q.mv.tn === g.id) {
    const s = g.langs(q.mv.x, q.mv.z), nara2 = b.a.inv.some((k) => k?.k === "taser" && (k.d ?? 0) > 0) || b.n("atz") > 0 ? 7 : 1.9;
    b.mem.hall = s > har(b, g) ? 1 : -1;
    styr(b, g, b.mem.hall, true);
    yield;
    if (Math.abs(s - har(b, g)) > nara2) yield* langs(b, s, 1.6, { run: true, stop: () => !b.vis || q.mv.tn !== g.id || b.dist(q.mv.x, q.mv.z) < nara2 });
    return true;
  }
  const A = (b.mem.hall ?? 1) < 0;
  if (oppna(b, g)[A ? 0 : 1]) {
    if (yield* uppUr(b, A, { run: true, stop: () => b.vis })) {
      b.seen = w2.t;
      b.fx = a.mv.x + g.ux * (A ? -6 : 6);
      b.fz = a.mv.z + g.uz * (A ? -6 : 6);
      b.fy = a.mv.y;
    }
    return true;
  }
  if (g.klar) b.say("Luckan \xE4r reglad fr\xE5n andra sidan. Vi beh\xF6ver en husrannsakan.", 60, "cop");
  b.shun("hal", 40);
  b.seen = -99;
  yield* upp2(b, a.mv.x, a.mv.z);
  return false;
}
function utgang(b, x, z, r) {
  const { w: w2 } = b;
  for (const g of w2.col.gangar) {
    if (!g.klar) continue;
    const p = andar(w2, g);
    for (const i of [0, 1]) {
      const d = p[i], e = p[1 - i];
      if (d?.hitt && d.v && e && d.team === CRIME && dist2(e.x, e.z, x, z) < r + 4 && dist2(d.x, d.z, x, z) > 8) return d;
    }
  }
  return null;
}
function* vakta(b, d, till2) {
  const { w: w2 } = b;
  b.say(`Jag vaktar tunnelns utg\xE5ng vid ${w2.place(d.x, d.z)}.`, 60, "cop");
  const s = b.stand(d.x, d.y + 1, d.z, 5.5) ?? w2.grid.spot(d.x + 4, d.z, 4);
  if (!s || !(yield* b.travel(s[0], s[1], 1.6, { fast: true, siren: true, stop: till2 }))) return false;
  const e = w2.t + 70;
  while (w2.t < e && !till2() && w2.deps.has(d.id)) {
    b.lookAt(d.x, d.y + 0.6, d.z, 3);
    yield;
  }
  return true;
}

// src/shared/sim/takkarta.ts
var cache = /* @__PURE__ */ new WeakMap();
var langd = (P2) => {
  let l = 0;
  for (let i = 1; i < P2.length; i++) l += dist2(P2[i - 1][0], P2[i - 1][2], P2[i][0], P2[i][2]) + Math.abs(P2[i][1] - P2[i - 1][1]) * 0.4;
  return l;
};
var vagar = (w2) => w2.m.tak.vagar;
function karta(w2) {
  let k = cache.get(w2);
  if (k) return k;
  const T2 = w2.m.tak, A = [], s = [], upp3 = [], ner2 = [];
  T2.vagar.forEach((v, i) => {
    A.push({ v: i, t: v.fran, x: v.a[0], y: v.a[1], z: v.a[2] }, { v: i, t: v.till, x: v.b[0], y: v.b[1], z: v.b[2] });
    const h = v.b[1] - v.a[1], L = dist2(v.a[0], v.a[2], v.b[0], v.b[2]);
    s.push(v.k === "stege" ? w2.col.stegar.filter((q) => q.own <= 0 && Math.abs(q.y0 - v.a[1]) < 0.6 && dist2(q.x, q.z, v.a[0], v.a[2]) < 1.2)[0] : void 0);
    if (v.k === "stege") {
      upp3.push(h / 2.6 + 1.6);
      ner2.push(h / 4.4 + 1.8);
    } else if (v.k === "lina") {
      upp3.push(L / 9.5 + 1.8);
      ner2.push(Infinity);
    } else {
      const t = (v.via ? langd([...v.via, v.b]) : L) / 4.6 + 0.3;
      upp3.push(t);
      ner2.push(t);
    }
  });
  k = { ruta: T2.tak.map((t) => {
    const c = Math.abs(t.c), n3 = Math.abs(t.n), x = t.hw * c + t.hd * n3, z = t.hw * n3 + t.hd * c;
    return [t.x - x, t.x + x, t.z - z, t.z + z];
  }), A, s, upp: upp3, ner: ner2 };
  cache.set(w2, k);
  return k;
}
var markY = (w2, x, z) => {
  const k = w2.grid.idx(x, z);
  if (k < 0) return w2.col.height(x, z);
  w2.grid.cell(k);
  return w2.grid.h[k];
};
function plats3(w2, x, y, z) {
  if (y < markY(w2, x, z) + 1.9) return { t: -1, v: -1 };
  const K = karta(w2);
  let t = -1, h = -1e9;
  K.ruta.forEach((r, i) => {
    if (x < r[0] || x > r[1] || z < r[2] || z > r[3]) return;
    const q = takHojd(w2.m.tak.tak[i], x, z);
    if (q > h && y > q - 1.1 && y < q + 3.4) {
      h = q;
      t = i;
    }
  });
  if (t >= 0) return { t, v: -1 };
  let e = -1, ed = 2;
  K.A.forEach((q, i) => {
    if (Math.abs(q.y - y) > 0.7) return;
    const d = dist2(q.x, q.z, x, z);
    if (d < ed) {
      ed = d;
      e = i;
    }
  });
  if (e >= 0) return { t: K.A[e].t, v: -1 };
  let v = -1, bd = 1.3;
  w2.m.tak.vagar.forEach((q, i) => {
    if (q.k === "lina") {
      const l = w2.m.tak.linor[q.i - 1], p = segDist(x, z, l.ax, l.az, l.bx, l.bz);
      if (p.d < bd && y > Math.min(l.ay, l.by) - 5 && y < l.ay) {
        bd = p.d;
        v = i;
      }
      return;
    }
    const P2 = q.via ?? [q.a, q.b];
    for (let j = 1; j < P2.length; j++) {
      const a = P2[j - 1], b = P2[j], p = segDist(x, z, a[0], a[2], b[0], b[2]), yy = a[1] + (b[1] - a[1]) * p.t;
      if (q.k === "stege" ? y < q.a[1] - 0.6 || y > q.b[1] + 0.6 : Math.abs(y - yy) > 1.2) continue;
      if (p.d < bd) {
        bd = p.d;
        v = i;
      }
    }
  });
  if (v >= 0) return { t: w2.m.tak.vagar[v].till, v };
  ed = 4.5;
  K.A.forEach((q, i) => {
    if (Math.abs(q.y - y) > 1.2) return;
    const d = dist2(q.x, q.z, x, z);
    if (d < ed) {
      ed = d;
      e = i;
    }
  });
  if (e >= 0) return { t: K.A[e].t, v: -1 };
  ed = 1.8;
  K.ruta.forEach((r, i) => {
    const X = Math.min(r[1] - 0.05, Math.max(r[0] + 0.05, x)), Z = Math.min(r[3] - 0.05, Math.max(r[2] + 0.05, z)), d = dist2(X, Z, x, z);
    if (d >= ed) return;
    const q = takHojd(w2.m.tak.tak[i], X, Z);
    if (y > q - 1.1 && y < q + 2.6) {
      ed = d;
      t = i;
    }
  });
  return { t, v: -1 };
}
var ovan = (p) => p.t >= 0 || p.v >= 0;
var GA = 4.4;
var GATA = 4.8;
var gang = (t, x, z, X, Z) => t < 0 ? dist2(x, z, X, Z) * 1.2 / GATA + 0.6 : dist2(x, z, X, Z) / GA + 0.1;
function tider(w2, S3, x, z, fara = [], stangd) {
  const K = karta(w2), n3 = K.A.length, d = new Float64Array(n3).fill(1e9), fran = new Int16Array(n3).fill(-1), satt = new Uint8Array(n3), klar = new Uint8Array(n3), risk = (e) => {
    let r = 0;
    for (const f of fara) {
      const q = Math.hypot(f.x - e.x, (f.y - e.y) * 0.7, f.z - e.z);
      if (q < f.r) r += (f.r - q) / f.r * f.k;
    }
    return r;
  };
  if (S3.v >= 0) {
    const v = w2.m.tak.vagar[S3.v];
    for (const e of [S3.v * 2, S3.v * 2 + 1]) {
      if (v.k === "lina" && !(e & 1)) continue;
      const q = K.A[e];
      d[e] = dist2(x, z, q.x, q.z) / GA + (v.k === "trappa" ? 2 : 0) + risk(q);
      satt[e] = 2;
    }
  } else K.A.forEach((q, e) => {
    if (q.t === S3.t) d[e] = gang(S3.t, x, z, q.x, q.z) + risk(q);
  });
  for (let r = 0; r < n3; r++) {
    let e = -1, b = 1e8;
    for (let i = 0; i < n3; i++) if (!klar[i] && d[i] < b) {
      b = d[i];
      e = i;
    }
    if (e < 0) break;
    klar[e] = 1;
    const q = K.A[e], upp3 = !(e & 1), o2 = e ^ 1, c = upp3 ? K.upp[q.v] : K.ner[q.v];
    if (c < 1e8 && !stangd?.(q.v, upp3)) {
      const g = b + c + risk(K.A[o2]);
      if (g < d[o2]) {
        d[o2] = g;
        fran[o2] = e;
        satt[o2] = 1;
      }
    }
    for (let i = 0; i < n3; i++) {
      if (klar[i] || K.A[i].t !== q.t || i === o2) continue;
      const p = K.A[i], g = b + gang(q.t, q.x, q.z, p.x, p.z) + risk(p);
      if (g < d[i]) {
        d[i] = g;
        fran[i] = e;
        satt[i] = 0;
      }
    }
  }
  return { d, fran, satt };
}
function leder(T2, e) {
  const o2 = [];
  for (let i = e; i >= 0; i = T2.fran[i]) if (T2.satt[i]) o2.push({ v: i >> 1, upp: !!(i & 1), ...T2.satt[i] === 2 ? { mitt: true } : {} });
  return o2.reverse();
}
function rutt(w2, S3, x, z, mal, fara = [], stangd) {
  if (S3.v < 0 && S3.t === mal.t) return [];
  const K = karta(w2), T2 = tider(w2, S3, x, z, fara, stangd);
  let o2 = -1, b = 1e8;
  K.A.forEach((q, e) => {
    if (q.t !== mal.t || T2.d[e] > 1e8 || !T2.satt[e]) return;
    const c = T2.d[e] + (mal.x === void 0 ? 0 : gang(mal.t, q.x, q.z, mal.x, mal.z));
    if (c < b) {
      b = c;
      o2 = e;
    }
  });
  return o2 < 0 ? null : leder(T2, o2);
}

// src/shared/sim/vaning.ts
var C3 = 0.4;
var R2 = 13;
var KROPP = 0.25;
var T = [];
var BRYT = [8, 14, 30, 45, 70];
var lucka = (w2, s) => {
  const x = s.x - s.s * 0.49, z = s.z - s.c * 0.49;
  for (const d of w2.deps.values()) if (DEPLOY[d.k].at === "lucka" && Math.abs(d.x - x) < 0.3 && Math.abs(d.z - z) < 0.3 && Math.abs(d.y - s.y1) < 0.4) return d;
  return null;
};
function hinder(w2, x, z, y, team, bryt) {
  const col = w2.col;
  let c = 0;
  for (const q of col.query(x - KROPP, z - KROPP, x + KROPP, z + KROPP, T)) {
    if (!(q.f & F_MOVE)) continue;
    const top = col.topAt(q, x, z), bot = q.th > 0 ? top - q.th : q.y0;
    if (top <= y + 0.5 || bot >= y + 1.7 || !col.overlapXZ(q, x, z, KROPP)) continue;
    if (q.own <= 0 || q.own >= 1e6) return -1;
    const d = w2.deps.get(q.own);
    if (d) {
      const f = DEPLOY[d.k];
      if (f.use === "door" && d.team === team) c += 0.5;
      else if (bryt && (f.use === "door" || f.link || d.k === "barricade" || d.k === "sandbag")) c += f.use === "door" ? 9 : 14;
      else return -1;
      continue;
    }
    const p = w2.pieces.get(q.own);
    if (!p || !bryt) return -1;
    c += BRYT[p.g] * (p.k === "racke" || p.k === "half" ? 0.4 : 1);
  }
  return c;
}
function rakt(w2, a, b, team, kant = false) {
  const L = dist2(a.x, a.z, b.x, b.z), n3 = Math.ceil(L / 0.3), ux = (b.x - a.x) / L * 0.42, uz = (b.z - a.z) / L * 0.42;
  for (let i = 1; i < n3; i++) {
    const t = i / n3, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
    if (Math.abs(w2.col.ground(x, z, 0.18, y + 0.45, 0).y - y) > 0.3 || hinder(w2, x, z, y, team, false) !== 0) return false;
    if (kant && (stup(w2, x - uz, z + ux, y) || stup(w2, x + uz, z - ux, y))) return false;
  }
  return true;
}
var stup = (w2, x, z, y, h = 1.3) => y - w2.col.ground(x, z, 0.1, y + 0.5, 0).y > h;
function* sok(b, mal, hit, o2) {
  const { w: w2, a } = b, col = w2.col, n3 = Math.ceil(R2 / C3), W = n3 * 2 + 1, X0 = a.mv.x - n3 * C3, Z0 = a.mv.z - n3 * C3, Y0 = a.mv.y, bryt = !!o2.bryt, P2 = [], G2 = [], F = [], klar = [], best = /* @__PURE__ */ new Map(), hk = [], hv = [];
  const push = (k, f) => {
    let i = hk.length;
    hk.push(k);
    hv.push(f);
    while (i > 0) {
      const p = i - 1 >> 1;
      if (hv[p] <= f) break;
      hk[i] = hk[p];
      hv[i] = hv[p];
      i = p;
    }
    hk[i] = k;
    hv[i] = f;
  };
  const pop = () => {
    const r = hk[0], k = hk.pop(), f = hv.pop(), m = hk.length;
    if (m) {
      let i = 0;
      for (; ; ) {
        let c = i * 2 + 1;
        if (c >= m) break;
        if (c + 1 < m && hv[c + 1] < hv[c]) c++;
        if (hv[c] >= f) break;
        hk[i] = hk[c];
        hv[i] = hv[c];
        i = c;
      }
      hk[i] = k;
      hv[i] = f;
    }
    return r;
  };
  const ny = (p, g, from) => {
    const i = Math.round((p.x - X0) / C3), j = Math.round((p.z - Z0) / C3);
    if (i < 0 || j < 0 || i >= W || j >= W) return;
    const key = (j * W + i) * 64 + Math.max(0, Math.min(63, Math.round((p.y - Y0) / 0.9) + 32)), e = best.get(key);
    if (e !== void 0 && (klar[e] || G2[e] <= g)) return;
    const k = P2.length;
    P2.push(p);
    G2.push(g);
    F.push(from);
    klar.push(false);
    best.set(key, k);
    push(k, g + (hit ? dist2(p.x, p.z, hit.x, hit.z) + Math.abs(p.y + 1 - hit.y) * 0.5 : 0));
  };
  ny({ x: a.mv.x, y: a.mv.y, z: a.mv.z }, 0, -1);
  const stegar = (o2.kant ? (
    /* mellan stadens tak är det kartan som bestämmer */
    []
  ) : col.stegar).filter((s) => Math.abs(s.x - a.mv.x) < R2 && Math.abs(s.z - a.mv.z) < R2).map((s) => {
    const L = lucka(w2, s), top = avkliv(col, s, s.x - HALL * s.s, s.z - HALL * s.c, 0), x = s.x - s.s * 0.55, z = s.z - s.c * 0.55;
    return { s, x, z, y: col.ground(x, z, 0.18, s.y0 + 0.5, 0).y, top, pris: !L || L.on ? 4 : L.team === a.team ? 5 : bryt ? L.k === "lucka2" ? 26 : 14 : -1 };
  }).filter((q) => q.top && q.pris > 0);
  for (let v = 0; hk.length && v < 6e3; ) {
    const k = pop();
    if (klar[k]) continue;
    klar[k] = true;
    const p = P2[k], g = G2[k];
    if (++v % 36 === 0) yield;
    if (mal(p.x, p.y, p.z)) {
      const l = [];
      for (let i2 = k; i2 > 0; i2 = F[i2]) l.push(P2[i2]);
      l.reverse();
      if (!l.length) return [p];
      const ut3 = [];
      let i = -1;
      while (i < l.length - 1) {
        const fr = i < 0 ? P2[0] : l[i];
        let j = i + 1;
        if (!l[j].s) for (let q = Math.min(l.length - 1, i + 14); q > j; q--) {
          let ok = true;
          for (let e = i + 1; e <= q; e++) if (l[e].s) {
            ok = false;
            break;
          }
          if (ok && rakt(w2, fr, l[q], a.team, o2.kant)) {
            j = q;
            break;
          }
        }
        ut3.push(l[j]);
        i = j;
      }
      return ut3;
    }
    let kc = 0;
    if (o2.kant) {
      for (let d = 0; d < 4; d++) if (stup(w2, p.x + DX2[d] * 0.55, p.z + DZ2[d] * 0.55, p.y)) kc += 0.9;
    }
    for (let d = 0; d < 8; d++) {
      const dx = DX2[d], dz = DZ2[d], x = p.x + dx * C3, z = p.z + dz * C3, y = col.ground(x, z, 0.18, p.y + 0.52, 0).y, fall = p.y - y;
      if (fall < -0.56 || fall > 4.3) continue;
      let c = hinder(w2, x, z, y, a.team, bryt);
      if (c < 0) continue;
      if (fall > 0.52) {
        const e = hinder(w2, x, z, p.y, a.team, bryt);
        if (e < 0) continue;
        c += e + 2 + fall;
      }
      ny({ x, y, z, slag: c > 5 }, g + (dx && dz ? 1.414 : 1) * C3 + c + kc, k);
    }
    for (const q of stegar) {
      const t = q.top;
      if (Math.abs(p.y - q.y) < 0.6 && dist2(p.x, p.z, q.x, q.z) < 0.45) ny({ x: t.x, y: t.y, z: t.z, s: q.s, upp: true }, g + q.pris, k);
      else if (Math.abs(p.y - t.y) < 0.3 && dist2(p.x, p.z, t.x, t.z) < 0.45) ny({ x: q.x, y: q.y, z: q.z, s: q.s }, g + q.pris, k);
    }
  }
  return null;
}
var DX2 = [1, -1, 0, 0, 1, 1, -1, -1];
var DZ2 = [0, 0, 1, -1, 1, -1, 1, -1];
function* slaSig(b, own3, x, y, z, stop) {
  const { w: w2, a } = b;
  if (!b.n("ram") && !(b.n("pump") && b.n("a12")) && bite(w2, own3) < 0.5) {
    if (w2.players(COP).some((q) => q !== a && q.st === OK && count(q.inv, "ram") > 0 && b.dist(q.mv.x, q.mv.z) < 40)) {
      yield* b.wait(1.2, () => b.lookAt(x, y, z));
      return 2;
    }
    b.mem.ram = w2.t;
    b.say("Det h\xE4r \xE4r f\xF6r h\xE5rt f\xF6r batongen. Vi beh\xF6ver murbr\xE4ckan!", 60, "cop");
    return 0;
  }
  const f = DEPLOY[w2.deps.get(own3)?.k ?? ""];
  b.trace(`sl\xE5r s\xF6nder ${w2.deps.get(own3)?.k ?? w2.pieces.get(own3)?.k} p\xE5 h\xF6jden ${y.toFixed(1)}`);
  b.say(f?.link ? "Vi bryter oss igenom muren!" : f?.at === "lucka" ? "Sl\xE5r in luckan!" : "Sl\xE5r in d\xF6rren!", 40, "cop");
  return (yield* b.smash(x, y, z, () => {
    const o2 = w2.deps.get(own3);
    return o2 ? DEPLOY[o2.k].use === "door" && !!o2.on : !w2.pieces.has(own3);
  }, 50, stop)) ? 1 : 0;
}
function* klattra2(b, q, o2) {
  const { w: w2, a } = b, s = q.s, m = a.mv;
  const L = lucka(w2, s);
  if (L && !L.on) {
    if (L.team === a.team) {
      yield* b.wait(0.3, () => b.lookAt(L.x, L.y, L.z));
      toggleDoor(w2, L, true);
    } else {
      if (!o2.bryt) return false;
      for (let i = 0; i < 9; i++) {
        const r = yield* slaSig(b, L.id, L.x, L.y, L.z, o2.stop);
        if (r === 1) break;
        if (!r) return false;
      }
    }
  }
  const hx = s.x - HALL * s.s, hz = s.z - HALL * s.c, d0 = dist2(m.x, m.z, hx, hz) || 1, x = q.upp ? s.s : (hx - m.x) / d0, z = q.upp ? s.c : (hz - m.z) / d0;
  let tag = false;
  a.kl = true;
  try {
    const end = w2.t + 5 + (s.y1 - s.y0) / 1.9;
    while (w2.t < end && a.st === OK) {
      const pa = m.lad > 0;
      b.steg = { x, z, ner: !q.upp, t: w2.tick };
      if (q.upp ? m.lad <= 0 && m.gr && m.mt <= 0 && m.y > s.y1 - 0.25 : m.gr && m.y < s.y0 + 0.45) return true;
      if (!pa && m.gr && o2.stop?.() || /* föll ner igen */
      tag && !pa && m.gr && q.upp && m.y < s.y1 - 1.2) return false;
      tag ||= pa;
      if (pa && !q.upp && o2.run) b.i.b |= B_CROUCH;
      else if (q.upp && !pa && m.gr) {
        const u = ((m.x - s.x) * s.c - (m.z - s.z) * s.s) * 1.3;
        b.go(x - u * s.c, z + u * s.s);
      } else b.go(x, z);
      yield;
    }
    return false;
  } finally {
    a.kl = m.lad > 0;
    if (!a.kl) b.steg = null;
  }
}
function* folj(b, P2, o2) {
  const { w: w2, a } = b, m = a.mv;
  for (let i = 0; i < P2.length; i++) {
    const q = P2[i];
    if (q.s) {
      if (!(yield* klattra2(b, q, o2))) return false;
      continue;
    }
    const sist = i === P2.length - 1;
    let end = w2.t + 4 + b.dist(q.x, q.z) * 0.7, ck = w2.t + 0.8, cx = m.x, cz = m.z, fast = 0;
    for (; ; ) {
      if (a.st !== OK || o2.stop?.()) return false;
      const dx = q.x - m.x, dz = q.z - m.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d < (sist ? 0.2 : 0.28) && Math.abs(m.y - q.y) < 1.2) break;
      if (w2.t > end) return false;
      if (o2.bryt && d > 0.05 && (q.slag || P2[i + 1]?.slag || P2[i - 1]?.slag)) {
        let own3 = 0, X = 0, Y = 0, Z = 0;
        for (const h of [0.7, 1.6]) {
          const r = w2.col.raycast(m.x, m.y + h, m.z, dx / d, 0, dz / d, Math.min(1.1, d + 0.4), F_MOVE), e = r?.shape?.own ?? 0, pk = w2.pieces.get(e)?.k;
          if (r && e > 0 && e < 1e6 && e !== o2.own && !w2.cars.has(e) && (pk ? isWall(pk) : w2.deps.get(e)?.team !== a.team)) {
            own3 = e;
            X = r.x + dx / d * 0.1;
            Y = r.y;
            Z = r.z + dz / d * 0.1;
            break;
          }
        }
        if (own3) {
          const r = yield* slaSig(b, own3, X, Y, Z, o2.stop);
          if (!r) return false;
          end = w2.t + 4 + d * 0.7;
          ck = w2.t + 0.8;
          continue;
        }
      }
      b.go(sist ? dx : dx / d, sist ? dz : dz / d, !!o2.run && d > 2.2);
      if (d < 0.6 && sist) b.go(dx / d * 0.6, dz / d * 0.6);
      b.doors(dx, dz);
      o2.tick?.();
      if (w2.t > ck) {
        ck = w2.t + 0.8;
        if (dist2(m.x, m.z, cx, cz) < 0.25) {
          b.i.b |= 1;
          if (++fast > 5) return false;
        }
        cx = m.x;
        cz = m.z;
      }
      yield;
    }
  }
  return true;
}
function uppe(b) {
  const { w: w2 } = b, m = b.a.mv, k = w2.grid.idx(m.x, m.z);
  if (k < 0 || b.a.car || !m.gr) return false;
  w2.grid.cell(k);
  if (m.y < w2.grid.h[k] + 1.9) return false;
  if (paTaket(b)) return true;
  const s = w2.col.ground(m.x, m.z, 0.25, m.y + 0.3, 0).s;
  return !!s && s.own > 0 && s.own < 1e6 && w2.pieces.has(s.own);
}
function mark(w2, x, z) {
  const k = w2.grid.idx(x, z);
  if (k < 0) return w2.col.height(x, z);
  w2.grid.cell(k);
  return w2.grid.h[k];
}
var hogt = (w2, x, y, z) => Math.abs(mark(w2, x, z) + 1 - y) > 2.05;
function* till(b, x, y, z, r = 1.9, o2 = {}) {
  const { w: w2, a } = b, own3 = o2.own ?? 0;
  if (a.car) yield* b.alight();
  if (a.mv.tn && !(yield* upp2(b, x, z, o2))) return false;
  const T2 = plats3(w2, x, y - 1, z), tak = ovan(T2);
  if ((tak || paTaket(b)) && !(yield* bytTak(b, x, y - 1, z, o2))) return false;
  if (tak) {
    if (b.dist(x, z) > 8 && !(yield* overTak(b, x, y - 1, z, o2, 5))) return false;
  } else if (b.dist(x, z) > 10 && !uppe(b) && !(yield* b.walk(x, z, 8.5, { breach: o2.bryt, stop: o2.stop, tick: o2.tick })) && b.dist(x, z) > 11.5) return false;
  const ser3 = (X, Y, Z) => {
    if (dist2(X, Z, x, z) > r || Math.abs(Y + 1 - y) > 1.95) return false;
    const ey = Y + 1.4, l = Math.hypot(x - X, y - ey, z - Z), h = w2.col.raycast(X, ey, Z, (x - X) / l, (y - ey) / l, (z - Z) / l, l, F_MOVE, own3);
    return !h || h.t > l - 0.5;
  };
  for (let q = 0; q < 3; q++) {
    if (o2.stop?.() || a.st !== OK) return false;
    if (a.mv.gr && ser3(a.mv.x, a.mv.y, a.mv.z)) return true;
    const P2 = yield* sok(b, ser3, { x, y, z }, tak ? { ...o2, kant: true } : o2);
    if (!P2) return false;
    if (yield* folj(b, P2, o2)) return true;
    if (b.mem.ram === w2.t) return false;
  }
  return ser3(a.mv.x, a.mv.y, a.mv.z);
}
function* ner(b, o2 = {}) {
  const { w: w2, a } = b;
  if (paTaket(b)) {
    if (yield* bytTak(b, o2.mot?.[0], void 0, o2.mot?.[1], o2)) return true;
    if (o2.stop?.() || a.st !== OK) return false;
  }
  for (let q = 0; q < 3; q++) {
    if (!uppe(b)) return true;
    if (paTaket(b)) break;
    const P2 = yield* sok(b, (x, y, z) => {
      const k = w2.grid.idx(x, z);
      return k >= 0 && w2.grid.cell(k) === 1 && Math.abs(w2.grid.h[k] - y) < 0.6;
    }, null, o2);
    if (P2 && (yield* folj(b, P2, o2))) return true;
    if (o2.stop?.() || a.st !== OK) return false;
  }
  const s = w2.grid.spot(a.mv.x, a.mv.z, paTaket(b) ? 24 : 9);
  if (uppe(b) && s && !w2.players().some((p) => !p.bot && dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 40)) {
    const m = a.mv;
    m.x = s[0];
    m.z = s[1];
    m.y = mark(w2, s[0], s[1]) + 0.05;
    m.vx = m.vy = m.vz = 0;
    yield;
    return true;
  }
  return !uppe(b);
}

// src/shared/sim/botdrive.ts
var Track = class {
  constructor(P2, slow = 0) {
    this.P = P2;
    this.slow = slow;
    const o2 = [P2[0]];
    for (let i = 1; i < P2.length; i++) if (dist2(P2[i][0], P2[i][1], o2[o2.length - 1][0], o2[o2.length - 1][1]) > 0.3) o2.push(P2[i]);
    if (o2.length < 2) o2.push([o2[0][0] + 0.5, o2[0][1]]);
    this.P = P2 = o2;
    for (let i = 1; i < P2.length; i++) this.S.push(this.S[i - 1] + dist2(P2[i][0], P2[i][1], P2[i - 1][0], P2[i - 1][1]));
    this.len = this.S[P2.length - 1];
    for (let i = 0; i < P2.length; i++) {
      const p = P2[i - 1], q = P2[i], n3 = P2[i + 1];
      if (!p || !n3) {
        this.V.push(99);
        continue;
      }
      const t = Math.abs(wrapAngle(yawTo(q[0], q[1], n3[0], n3[1]) - yawTo(p[0], p[1], q[0], q[1])));
      this.V.push(t > 0.62 ? 6.6 : t > 0.38 ? 9 : t > 0.18 ? 14 : 99);
    }
  }
  P;
  slow;
  S = [0];
  V = [];
  len = 0;
  q = { s: 0, lat: 0, dir: 0 };
  /** Punkten s meter in på banan, o meter åt höger. */
  at(s, o2, r) {
    const { P: P2, S: S3 } = this;
    let i = 0;
    while (i < P2.length - 2 && S3[i + 1] < s) i++;
    const p = P2[i], q = P2[i + 1], l = S3[i + 1] - S3[i], k = (s - S3[i]) / l, dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l;
    r.x = p[0] + dx * k * l - dz * o2;
    r.z = p[1] + dz * k * l + dx * o2;
  }
  /** Var på banan är vi? Letar en bit framåt från s0. */
  proj(x, z, s0, ahead = 24) {
    const { P: P2, S: S3, q } = this;
    let b = 1e9;
    for (let i = 0; i < P2.length - 1; i++) {
      if (S3[i + 1] < s0 - 4) continue;
      if (S3[i] > s0 + ahead) break;
      const p = P2[i], n3 = P2[i + 1], l = S3[i + 1] - S3[i], dx = (n3[0] - p[0]) / l, dz = (n3[1] - p[1]) / l, t = clamp((x - p[0]) * dx + (z - p[1]) * dz, 0, l), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) + Math.max(0, s0 - 1 - S3[i] - t) * 0.5;
      if (d < b) {
        b = d;
        q.s = S3[i] + t;
        q.lat = d;
        q.dir = Math.atan2(-dx, -dz);
      }
    }
    return q;
  }
  /** Högsta fart här med tanke på kommande kurvor. */
  limit(s, want) {
    const { S: S3, V } = this;
    for (let i = 1; i < V.length; i++) {
      const d = S3[i] - s;
      if (d < -3) continue;
      if (d > 80) break;
      if (V[i] < 90) want = Math.min(want, Math.sqrt(V[i] ** 2 + 14 * Math.max(0, d - 2.5)));
    }
    if (s < this.slow) want = Math.min(want, 5.5);
    return Math.min(want, Math.sqrt(9 + 11 * Math.max(0, this.len - s)));
  }
};
function route(w2, c, x, z) {
  const team = w2.actors.get(c.seats[0])?.team ?? 0;
  const M = w2.m, N2 = M.nav;
  const pre = [[c.x, c.z]];
  let sx = c.x, sz = c.z, S3 = onRoad(M, sx, sz), slow = 0;
  if (S3.d > S3.e.w * 0.5 - 0.6) {
    const busy = /* @__PURE__ */ new Set();
    for (const q of w2.cars.values()) {
      if (q === c || dist2(q.x, q.z, c.x, c.z) > 45 || Math.hypot(q.vx, q.vz) > 1.5) continue;
      const D7 = CARS[q.k], fx = fwdX(q.yaw), fz = fwdZ(q.yaw), R3 = D7.hw + CARS[c.k].hw;
      for (let l = -D7.hl; l <= D7.hl + 0.1; l += D7.hl / 2) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < (R3 + 0.2) ** 2) busy.add(w2.grid.idx(q.x + fx * l + i, q.z + fz * l + j));
    }
    const p = w2.grid.exit(c.x, c.z, busy, (X, Z) => {
      const o3 = onRoad(M, X, Z);
      return o3.d < o3.e.w * 0.5 - 1;
    }, team ? [...w2.deps.values()].filter((d) => d.team === team && gate(d) && dist2(d.x, d.z, c.x, c.z) < 40) : []);
    if (p) {
      for (const q of p) pre.push(q);
      [sx, sz] = p[p.length - 1];
      S3 = onRoad(M, sx, sz);
      for (let i = 1; i < pre.length; i++) slow += dist2(pre[i][0], pre[i][1], pre[i - 1][0], pre[i - 1][1]);
    }
  }
  const T2 = onRoad(M, x, z);
  let pts = [];
  if (S3.e === T2.e) pts = [{ x: S3.x, z: S3.z, n: -1 }, { x: T2.x, z: T2.z, n: -1 }];
  else {
    let bc = 1e9;
    const yaw = pre.length > 1 ? yawTo(pre[pre.length - 2][0], pre[pre.length - 2][1], sx, sz) : c.yaw;
    for (const u of [S3.e.a, S3.e.b]) for (const v of [T2.e.a, T2.e.b]) {
      const p = roadPath(M, u, v);
      if (!p.length) continue;
      let q = dist2(S3.x, S3.z, N2[u].x, N2[u].z) + dist2(T2.x, T2.z, N2[v].x, N2[v].z);
      for (let i = 1; i < p.length; i++) q += dist2(N2[p[i]].x, N2[p[i]].z, N2[p[i - 1]].x, N2[p[i - 1]].z);
      if (Math.abs(wrapAngle(yawTo(S3.x, S3.z, N2[u].x, N2[u].z) - yaw)) > 1.8) q += 14;
      if (q < bc) {
        bc = q;
        pts = [{ x: S3.x, z: S3.z, n: -1 }, ...p.map((n3) => ({ x: N2[n3].x, z: N2[n3].z, n: n3 })), { x: T2.x, z: T2.z, n: -1 }];
      }
    }
  }
  const o2 = pre;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], l = dist2(p.x, p.z, q.x, q.z);
    if (l < 0.5) continue;
    const dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, wd = p.n >= 0 && q.n >= 0 ? edgeW(M, p.n, q.n) : i === 0 ? S3.e.w : T2.e.w, off = Math.min(2.3, wd * 0.24), c1 = i === 0 ? Math.min(5, l * 0.4) : Math.min(6, l * 0.3), c2 = i === pts.length - 2 ? 0 : Math.min(6, l * 0.3);
    o2.push([p.x + dx * c1 - dz * off, p.z + dz * c1 + dx * off], [q.x - dx * c2 - dz * off, q.z - dz * c2 + dx * off]);
  }
  if (!slow) while (o2.length > 2 && dist2(o2[1][0], o2[1][1], c.x, c.z) < 5) o2.splice(1, 1);
  if (o2.length < 2) o2.push([x, z]);
  return new Track(o2, slow);
}
var tmp = [];
var tp = { x: 0, z: 0 };
var Pilot = class {
  constructor(w2, c, a) {
    this.w = w2;
    this.c = c;
    this.a = a;
    this.D = CARS[c.k];
    this.cs = carCircles(c.k);
  }
  w;
  c;
  a;
  F;
  cs;
  D;
  n = 0;
  /** Samlar allt som bilen kan krocka med i närheten. */
  sense(R3, skip = 0, genom2 = 0) {
    const { w: w2, c, D: D7, cs } = this, col = w2.col;
    const deck = c.y - col.height(c.x, c.z) > 0.6;
    const S3 = [], tight = /* @__PURE__ */ new Set();
    for (const s of col.query(c.x - R3, c.z - R3, c.x + R3, c.z + R3, tmp)) {
      if (!(s.f & F_MOVE) || s.own === c.id || w2.cars.has(s.own)) continue;
      if (genom2 && s.f & F_LOS) {
        const q = col.losa.get(s.own - OWN_LOS);
        if (q.m <= 0.06 && genom2 > q.v + 1.5) continue;
      }
      const nx = clamp(s.x, c.x - R3, c.x + R3), nz = clamp(s.z, c.z - R3, c.z + R3), y = deck ? c.y : col.height(nx, nz);
      if (s.y1 + Math.abs(s.slope) < Math.min(y, c.y) + 0.3) continue;
      S3.push(s);
    }
    this.F = { S: S3, tight, C: [], M: [], deck };
    const fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
    for (const s of S3) for (const o2 of cs) if (col.overlapXZ(s, c.x + fx * o2, c.z + fz * o2, D7.hw + 0.26)) {
      tight.add(s);
      break;
    }
    for (const q of w2.cars.values()) {
      if (q === c || q.id === skip || dist2(q.x, q.z, c.x, c.z) > R3 + 12 || Math.abs(q.y - c.y) > 3) continue;
      const d = CARS[q.k], qx = fwdX(q.yaw), qz = fwdZ(q.yaw), L = d.hl - d.hw;
      let near4 = false;
      for (const o2 of cs) for (const e of [-L, 0, L]) if (Math.hypot(c.x + fx * o2 - q.x - qx * e, c.z + fz * o2 - q.z - qz * e) < D7.hw + d.hw + 0.32) near4 = true;
      this.F.C.push({ x: q.x, z: q.z, vx: q.vx, vz: q.vz, fx: qx, fz: qz, L, r: d.hw, tight: near4 });
    }
    for (const q of w2.actors.values()) if (!q.gone && !q.car && q !== this.a && q.st !== DEAD && q.id !== skip && dist2(q.mv.x, q.mv.z, c.x, c.z) < R3) this.F.M.push({ x: q.mv.x, z: q.mv.z, vx: q.mv.vx, vz: q.mv.vz });
  }
  /** 0 fritt, 1 fast hinder, 2 bil, 3 människa */
  bump(x, z, yaw, t) {
    const { w: w2, c, D: D7, F, cs } = this, fx = fwdX(yaw), fz = fwdZ(yaw), y = F.deck ? c.y : w2.col.height(x, z), lo = y + 0.42, hi = y + D7.h * 0.85;
    for (const o2 of cs) {
      const px = x + fx * o2, pz = z + fz * o2;
      for (const s of F.S) {
        const dx = s.x - px, dz = s.z - pz, R3 = s.r + D7.hw + 0.2;
        if (dx * dx + dz * dz > R3 * R3) continue;
        const top = w2.col.topAt(s, px, pz), bot = s.th > 0 ? top - s.th : s.y0;
        if (top <= lo || bot >= hi) continue;
        if (w2.col.overlapXZ(s, px, pz, D7.hw + (F.tight.has(s) ? -0.03 : 0.18))) return 1;
      }
      for (const q of F.C) {
        const X = q.x + q.vx * t, Z = q.z + q.vz * t;
        if (Math.abs(X - px) > 7 || Math.abs(Z - pz) > 7) continue;
        const l = clamp((px - X) * q.fx + (pz - Z) * q.fz, -q.L, q.L), R3 = D7.hw + q.r + (q.tight ? -0.02 : 0.22);
        const ex = px - X - q.fx * l, ez = pz - Z - q.fz * l;
        if (ex * ex + ez * ez < R3 * R3) return 2;
      }
      for (const q of F.M) {
        const ex = q.x + q.vx * t - px, ez = q.z + q.vz * t - pz;
        if (ex * ex + ez * ez < (D7.hw + 0.65) ** 2) return 3;
      }
    }
    return 0;
  }
  /** Kör framåt i tanken. o = sidoläge på banan, eller fast styrutslag om k är satt. */
  roll(T2, f, vt, o2, k, n3, r) {
    const { D: D7, w: w2 } = this, dt = 0.12;
    let { x, z, yaw, v, st, s } = f, d = 0;
    r.hit = 0;
    r.t = n3 * dt;
    void w2;
    this.n++;
    for (let i = 1; i <= n3; i++) {
      const mx = 0.62 / (1 + v * v * 42e-4);
      let want;
      if (k === null) {
        const L = 3.2 + Math.abs(v) * 0.45;
        s = T2.proj(x, z, s, 14).s;
        T2.at(s + L, o2, tp);
        const a = wrapAngle(yawTo(x, z, tp.x, tp.z) - yaw);
        want = clamp(-Math.atan(2 * D7.wb * Math.sin(a) / L) * (Math.abs(a) > 1.57 ? 3 : 1), -mx, mx);
      } else want = k * mx;
      st = damp(st, want, 7, dt);
      v += clamp(vt - v, -13 * dt, (v < -0.3 ? 15 : D7.acc) * 0.85 * dt);
      const lim = D7.grip * 1.1 / Math.max(2, Math.abs(v));
      yaw -= clamp(v * Math.tan(st) / D7.wb, -lim, lim) * dt;
      x += fwdX(yaw) * v * dt;
      z += fwdZ(yaw) * v * dt;
      d += Math.abs(v) * dt;
      const h = this.bump(x, z, yaw, i * dt);
      if (h) {
        r.hit = h;
        r.t = i * dt;
        break;
      }
    }
    const e = T2.proj(x, z, f.s, 40);
    r.s = e.s;
    r.lat = e.lat;
    r.err = Math.abs(wrapAngle(yaw - e.dir));
    r.x = x;
    r.z = z;
    r.yaw = yaw;
    r.v = v;
    r.d = d;
    return r;
  }
};
function* wriggle(pl, T2, c, s0, look, max = 900) {
  const D7 = CARS[c.k], step = 0.9, open = [{ x: c.x, z: c.z, yaw: c.yaw, g: 0, f: 0, dir: 0, k: 0, up: null }], done = /* @__PURE__ */ new Set(), o2 = mk3();
  let n3 = 0;
  const key = (q) => (Math.round((q.x - c.x) * 2) + 90) * 200 * 24 + (Math.round((q.z - c.z) * 2) + 90) * 24 + (Math.round(q.yaw / 0.2618) % 24 + 24) % 24;
  while (open.length && n3 < max) {
    let b = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[b].f) b = i;
    const q = open[b];
    open[b] = open[open.length - 1];
    open.pop();
    const K = key(q);
    if (done.has(K)) continue;
    done.add(K);
    if (++n3 % 110 === 0) yield;
    const e = T2.proj(q.x, q.z, s0, look), es = e.s, lat = e.lat, err = Math.abs(wrapAngle(q.yaw - e.dir));
    T2.at(es + 4, 0, tp);
    const ahead = Math.abs(wrapAngle(yawTo(q.x, q.z, tp.x, tp.z) - q.yaw));
    if (q.up && q.dir > 0 && lat < 1.7 && err < 0.85 && ahead < 1.1) {
      const h = pl.roll(T2, { x: q.x, z: q.z, yaw: q.yaw, v: 2, st: -q.k * 0.3, s: es }, 5, 0, null, 11, o2);
      if (!h.hit || h.d > 6) {
        const l = [];
        for (let p = q; p?.up; p = p.up) {
          const m = l[l.length - 1];
          if (m && m.dir === p.dir && m.k === p.k) m.len += step;
          else l.push({ dir: p.dir, k: p.k, len: step });
        }
        return l.reverse();
      }
    }
    if (Math.abs(q.x - c.x) > 14 || Math.abs(q.z - c.z) > 14) continue;
    for (const dir of [1, -1]) for (const k of [0, -0.95, 0.95]) {
      const w2 = Math.tan(k * 0.6) / D7.wb * dir;
      let { x, z, yaw } = q, hit = 0;
      for (let i = 0; i < 3 && !hit; i++) {
        yaw -= w2 * step / 3;
        x += fwdX(yaw) * dir * step / 3;
        z += fwdZ(yaw) * dir * step / 3;
        if (i) hit = pl.bump(x, z, yaw, 0);
      }
      if (hit) continue;
      const m = { x, z, yaw, g: q.g + step * (dir < 0 ? 1.35 : 1) + (q.dir && q.dir !== dir ? 1.3 : 0) + (q.k !== k ? 0.12 : 0), f: 0, dir, k, up: q };
      if (done.has(key(m))) continue;
      const p = T2.proj(x, z, s0, look);
      m.f = m.g + Math.max(0, p.lat - 0.8) * 1.1 + Math.abs(wrapAngle(yaw - p.dir)) * D7.wb * 0.9 - Math.min(6, p.s - s0) * 0.3;
      open.push(m);
    }
  }
  return null;
}
var mk3 = () => ({ hit: 0, d: 0, t: 0, x: 0, z: 0, yaw: 0, v: 0, s: 0, lat: 0, err: 0 });
var O1 = mk3();
var OFFS = [0, 1.3, -1.6, 2.4, -3, -4.4, -5.8, 3.6];
function* driveTo(b, x, z, r, o2) {
  const { w: w2, a } = b;
  let c = b.car();
  if (!c || a.seat !== 0) return false;
  const car = c, D7 = CARS[c.k], pl = new Pilot(w2, c, a);
  let T2 = route(w2, c, x, z), s = 0, off = 0, mode = 0, hold = 0, mx = 0, want = 0, block = 0, tries = 0, re = 0, end = w2.t + (o2.t ?? 35 + dist2(c.x, c.z, x, z) / 3.4), jam = 0, plan = null, odo = 0, think = 0, man = false, mark2 = w2.t + 8, mpx = c.x, mpz = c.z, lost = false;
  const quit = function* () {
    b.shun("car" + car.id, 75);
    yield* b.alight();
    return false;
  };
  for (; ; ) {
    c = b.car();
    if (!c || c.hp <= 0 || a.seat !== 0 || a.st !== OK) return false;
    if (w2.t > end || tries > 6 || c.y < WATER_Y + 0.25) return yield* quit();
    if (o2.stop?.()) return true;
    if (w2.night && !c.lights && !D7.two) command(w2, a, "lights", []);
    if (a.team === CRIME && w2.tick % 20 === 0) {
      for (const d of w2.deps.values()) if (d.team === CRIME && !d.on && gate(d) && dist2(d.x, d.z, c.x, c.z) < 12) {
        b.i.b |= B_HORN;
        break;
      }
    }
    const v = carSpeed(c), sp = Math.abs(v), ch = o2.chase?.() ?? null, cd = ch ? dist2(ch.mv.x, ch.mv.z, c.x, c.z) : 0;
    const g = o2.goal?.();
    if (g && !ch && w2.t > re && dist2(g[0], g[1], x, z) > 9) {
      x = g[0];
      z = g[1];
      T2 = route(w2, c, x, z);
      s = 0;
      re = w2.t + 1.2;
      end = Math.max(end, w2.t + 25);
    }
    if (w2.t > mark2) {
      if (dist2(c.x, c.z, mpx, mpz) < 2.2 && mode !== 2 && w2.t > jam) {
        tries += 1;
        mode = mode ? 0 : 1;
        hold = w2.t + 1.2;
        mx = w2.rng.sign() * w2.rng.next();
        jam = w2.t;
        if (tries >= 2) {
          T2 = route(w2, c, x, z);
          s = 0;
        }
      }
      mark2 = w2.t + 5;
      mpx = c.x;
      mpz = c.z;
    }
    if ((w2.tick + a.id) % 3 === 0) {
      const sight = ch && cd < 75 && w2.col.los(c.x, c.y + 0.9, c.z, ch.mv.x, ch.mv.y + 0.9, ch.mv.z, F_MOVE, ch.car || c.id);
      if (ch) {
        if (sight) {
          T2 = new Track([[c.x, c.z], [ch.mv.x + ch.mv.vx * 0.55, ch.mv.z + ch.mv.vz * 0.55]]);
          s = 0;
          lost = false;
          end = w2.t + 25;
        } else if (!lost || w2.t > re && dist2(ch.mv.x, ch.mv.z, x, z) > 14) {
          const q = g ?? [ch.mv.x, ch.mv.z];
          x = q[0];
          z = q[1];
          T2 = route(w2, c, x, z);
          s = 0;
          lost = true;
          re = w2.t + 1.5;
          end = Math.max(end, w2.t + 20);
        }
      }
      let pj = T2.proj(c.x, c.z, s, s < T2.slow ? 7 : 24);
      if (!sight && pj.lat > 5.5 && w2.t > re) {
        T2 = route(w2, c, x, z);
        re = w2.t + 2;
        pj = T2.proj(c.x, c.z, 0, 7);
      }
      s = pj.s;
      const left = T2.len - s;
      if (!sight && (dist2(c.x, c.z, x, z) < r || left < 2.5)) {
        if (sp < 1.4) return true;
        b.i.mz = v > 0 ? -1 : 0.7;
        mx = 0;
        want = 0;
        yield;
        continue;
      }
      const out = !inCity2(c.x, c.z);
      let top = Math.min(D7.top * 0.94, o2.fast ? out ? 25 : 18.5 : out ? 17 : 12.5);
      if (sight) top = ch.car ? Math.min(D7.top, Math.hypot(ch.mv.vx, ch.mv.vz) + 3 + cd * 0.35) : Math.min(20, cd * 0.9);
      else top = T2.limit(s, top);
      pl.sense(9 + Math.min(26, sp * 1.5), sight ? ch.car || ch.id : 0, (o2.fast || ch) && !D7.two ? sp : 0);
      const f = { x: c.x, z: c.z, yaw: c.yaw, v, st: c.steer, s }, n3 = 12;
      const back = wrapAngle(yawTo(c.x, c.z, ...aimAt(T2, s + 4)) - c.yaw);
      man = false;
      if (w2.t >= hold) {
        let bc = 1e9, bo = 0, bh = 0, bd = 99;
        for (const q of OFFS) {
          const e = pl.roll(T2, f, Math.max(3, top), q, null, n3, O1);
          const cost = Math.abs(q) * 0.5 + Math.abs(q - off) * 0.25 - (e.s - s) * 0.5 + e.err * 1.2 + (e.hit ? 9 + (1 - e.t / (n3 * 0.12)) * 16 + (e.hit === 3 ? 3 : 0) : 0);
          if (cost < bc) {
            bc = cost;
            bo = q;
            bh = e.hit;
            bd = e.d;
          }
          if (!e.hit && q === 0 && e.err < 0.9) break;
        }
        want = top;
        if (bh) {
          want = Math.min(top, Math.sqrt(Math.max(0, (bd - (bh === 3 ? 2 : 1)) * 13)));
          man = bh === 3;
        }
        off = bo;
        mode = 0;
        const tight = sp < 3.2 && (bh && bd < 3.4 || Math.abs(back) > 1.75);
        block = bh && bd < 3.4 && sp < 2 ? block + 3 * TICK : Math.max(0, block - TICK);
        if (tight && w2.t > think && (block > (bh === 1 ? 0.15 : 0.9) || Math.abs(back) > 1.75)) {
          pl.sense(17, 0);
          {
            const g2 = wriggle(pl, T2, c, s, s < T2.slow ? 9 : 16);
            let q = g2.next();
            while (!q.done) {
              b.i.b |= B_JUMP;
              b.i.mz = 0;
              yield;
              if (!b.car() || a.seat !== 0) return false;
              q = g2.next();
            }
            plan = q.value;
          }
          think = w2.t + (plan ? 0.5 : 2.5);
          b.trace(plan ? `fickman\xF6ver ${plan.map((m) => (m.dir > 0 ? "+" : "-") + m.len.toFixed(0)).join("")}` : "hittar ingen man\xF6ver");
          block = 0;
          odo = 0;
          if (plan) {
            mode = 2;
            hold = w2.t + 14;
          } else {
            tries += 0.5;
            mode = 1;
            mx = b.rnd(-1, 1);
            hold = w2.t + 0.9;
          }
        }
      } else if (mode === 1) {
        const e = pl.roll(T2, f, -4, 0, mx, 3, O1);
        if (e.hit && e.d < 0.9) {
          hold = w2.t;
          if (sp < 0.5) tries += 0.12;
        }
      }
    }
    if (mode === 2 && plan && w2.t < hold) {
      const m = plan[0];
      odo += (m.dir * v > 0 ? sp : 0) * TICK;
      const next = plan[1], left = m.len - odo - (next && next.dir !== m.dir ? sp * sp * 0.035 : 0);
      b.i.mx = m.k;
      const t = m.dir * Math.min(2.7, 1.1 + left * 1.3), set = Math.abs(c.steer - m.k * 0.6) < 0.16 || sp > 0.8;
      b.i.mz = !set && odo < 0.1 ? 0 : m.dir * v < -0.4 ? m.dir : Math.abs(v) < Math.abs(t) ? m.dir * 0.75 : m.dir * -0.1;
      if (!set && odo < 0.1) b.i.b |= B_JUMP;
      if (sp < 0.12 && set) {
        jam = jam || w2.t;
        if (w2.t - jam > 1) {
          jam = 0;
          plan = null;
          hold = w2.t;
          tries += 0.5;
          think = 0;
        }
      } else jam = 0;
      if (left <= 0.05 && plan) {
        plan.shift();
        odo = 0;
        if (!plan.length) {
          plan = null;
          hold = w2.t;
        }
      }
    } else if (mode === 1 && w2.t < hold) {
      b.i.mx = mx;
      b.i.mz = clamp((-4 - v) * 0.5, -1, 1);
    } else {
      T2.at(s + 3.2 + sp * 0.45, off, tp);
      const L = Math.max(3, dist2(tp.x, tp.z, c.x, c.z)), an = wrapAngle(yawTo(c.x, c.z, tp.x, tp.z) - c.yaw), lim = 0.62 / (1 + sp * sp * 42e-4);
      b.i.mx = Math.abs(an) > 1.57 ? -Math.sign(an) : clamp(-Math.atan(2 * D7.wb * Math.sin(an) / L) / lim, -1, 1);
      const d = want - v;
      b.i.mz = want < 0.4 ? v > 0.4 ? -1 : 0 : d > 0 ? Math.min(1, 0.25 + d * 0.3) : d < -4 ? -1 : d < -1.2 ? -0.5 : 0;
      if (want < 0.4 && sp < 0.6) b.i.b |= B_JUMP;
      if (man && sp > 1 && w2.tick % 40 < 8) b.i.b |= B_HORN;
      if (want > 1 && sp < 0.45) {
        jam = jam || w2.t;
        if (w2.t - jam > 1.1) {
          jam = 0;
          tries += 0.7;
          mode = 1;
          hold = w2.t + 1.1;
          mx = an > 0 ? 1 : -1;
          if (tries % 2 > 1) mx = -mx;
        }
      } else {
        jam = 0;
        if (sp > 6) tries = Math.max(0, tries - TICK * 0.12);
      }
    }
    yield;
  }
}
function aimAt(T2, s) {
  T2.at(s, 0, tp);
  return [tp.x, tp.z];
}

// src/shared/sim/botcore.ts
var minds = /* @__PURE__ */ new WeakMap();
var pathTick = /* @__PURE__ */ new WeakMap();
var newMind = () => ({ claims: /* @__PURE__ */ new Map(), site: null, siteT: 0, known: /* @__PURE__ */ new Set(), been: /* @__PURE__ */ new Map(), said: /* @__PURE__ */ new Map(), heist: -999, tips: /* @__PURE__ */ new Map() });
function mind(w2, team) {
  let m = minds.get(w2);
  if (!m) minds.set(w2, m = [newMind(), newMind(), newMind()]);
  return m[team];
}
var inCity2 = (x, z) => x > -133 && x < 133 && z > 6;
var edgeCache = /* @__PURE__ */ new WeakMap();
function roadEdges(m) {
  let e = edgeCache.get(m);
  if (e) return e;
  e = [];
  for (const n3 of m.nav) for (const l of n3.links) if (l > n3.id) {
    const o2 = m.nav[l], x = (n3.x + o2.x) / 2, z = (n3.z + o2.z) / 2;
    let w2 = 6, bd = 9;
    for (const r of m.roads) for (let i = 0; i < r.pts.length - 1; i++) {
      const p = r.pts[i], q = r.pts[i + 1], d = segDist(x, z, p.x, p.z, q.x, q.z).d;
      if (d < bd) {
        bd = d;
        w2 = r.w;
      }
    }
    e.push({ a: n3.id, b: l, w: w2 });
  }
  edgeCache.set(m, e);
  return e;
}
function onRoad(m, x, z) {
  let b, bd = 1e9;
  for (const e of roadEdges(m)) {
    const p = m.nav[e.a], q = m.nav[e.b], s = segDist(x, z, p.x, p.z, q.x, q.z);
    if (s.d < bd) {
      bd = s.d;
      b = { e, t: s.t, d: s.d, x: p.x + (q.x - p.x) * s.t, z: p.z + (q.z - p.z) * s.t };
    }
  }
  return b;
}
var edgeW = (m, a, b) => roadEdges(m).find((e) => e.a === a && e.b === b || e.a === b && e.b === a)?.w ?? 6;
var SKILL = { react: [0.95, 0.55, 0.28], noise: [0.052, 0.03, 0.017], lag: [0.24, 0.15, 0.08], turn: [4.2, 6.5, 9.5], see: [62, 82, 104] };
var Bot = class {
  constructor(w2, a) {
    this.w = w2;
    this.a = a;
    this.ly = a.yaw;
    this.born = w2.t;
  }
  w;
  a;
  i = noInput();
  task = null;
  name = "";
  pr = 0;
  since = 0;
  born;
  /** motståndaren vi har ögonen på */
  foe = 0;
  vis = false;
  first = 0;
  seen = -99;
  fx = 0;
  fy = 0;
  fz = 0;
  foes = 0;
  order = null;
  bad = /* @__PURE__ */ new Map();
  mem = {};
  /** stegen vi är på: hållet, om det går neråt, och när uppgiften senast styrde */
  steg = null;
  ly;
  lp = 0;
  lr = 0;
  wx = 0;
  wz = 0;
  wr = false;
  nx = 0;
  ny = 0;
  tired = false;
  shotT = 0;
  burst = 0;
  sayT = -99;
  strafe = 1;
  strafeT = 0;
  path = null;
  pi = 0;
  /** Fast nivå för tester, annars −1. */
  lv = -1;
  /** Vilar fram till den här tiden. */
  rest = 0;
  /** Svårighetsgraden gäller motståndarna. Den som spelar ihop med en människa är alltid normalbra. */
  get skill() {
    if (this.lv >= 0) return this.lv;
    if (this.w.t > this.skT) {
      this.skT = this.w.t + 1;
      this.sk = this.w.players(this.a.team).some((p) => !p.bot) ? 1 : this.w.skill;
    }
    return this.sk;
  }
  sk = 1;
  skT = -1;
  get m() {
    return this.a.mv;
  }
  get mind() {
    return mind(this.w, this.a.team);
  }
  dist(x, z) {
    return dist2(this.a.mv.x, this.a.mv.z, x, z);
  }
  rnd(a = 0, b = 1) {
    return a + (b - a) * this.w.rng.next();
  }
  trace(s) {
    this.w.botLog?.(this.a, s);
  }
  // ---------- Början och slutet av varje steg ----------
  begin() {
    this.i = noInput();
    this.lr = 0;
    this.wx = this.wz = 0;
    this.wr = false;
  }
  end() {
    const { a, i } = this;
    i.s = a.seq + 1;
    i.rt = this.w.t;
    if (!this.lr && (this.wx || this.wz)) {
      this.ly = Math.atan2(-this.wx, -this.wz);
      this.lp = -0.04;
      this.lr = 7.5;
    }
    if (a.car && !this.lr) {
      const c = this.car();
      if (c) {
        this.ly = c.yaw;
        this.lp = 0;
        this.lr = 6;
      }
    }
    if (a.mv.gr && !a.car && !a.kl && !a.mv.tn) this.kant();
    const m = (this.lr || 4) * TICK, k = 0.36;
    const yaw = wrapAngle(a.yaw + clamp(wrapAngle(this.ly - a.yaw) * k, -m, m)), ap = clamp(a.ap + clamp((this.lp - a.ap) * k, -m, m), -1.4, 1.4);
    i.yaw = i.ay = yaw;
    i.pitch = i.ap = ap;
    if (!a.car && (this.wx || this.wz)) {
      const l = Math.hypot(this.wx, this.wz), x = this.wx / l, z = this.wz / l, fx = fwdX(yaw), fz = fwdZ(yaw), s = Math.min(1, l);
      i.mz = (x * fx + z * fz) * s;
      i.mx = (-x * fz + z * fx) * s;
      const st = a.mv.st;
      if (st < 0.06) this.tired = true;
      else if (st > 0.42) this.tired = false;
      if (this.wr && !this.tired && i.mz > 0.3) i.b |= B_SPRINT;
    }
    return i;
  }
  /** Aldrig rakt ut över kanten på ett högt tak: gå längs den i stället, eller stanna. */
  kant() {
    const { w: w2, a } = this, m = a.mv;
    if (m.y - w2.col.height(m.x, m.z) < 4.7) return;
    const v = Math.hypot(m.vx, m.vz), brant = (X, Z) => {
      const g = w2.col.ground(X, Z, 0.1, m.y + 0.5, 0);
      return m.y - g.y > 4.7 || !!(g.s && g.s.f & F_BRANT);
    };
    if (v > 1.3 && brant(m.x + m.vx * 0.15, m.z + m.vz * 0.15) && !brant(m.x, m.z)) {
      this.wx = -m.vx / v;
      this.wz = -m.vz / v;
      this.wr = false;
      return;
    }
    if (!this.wx && !this.wz) return;
    const l = Math.hypot(this.wx, this.wz), x = this.wx / l, z = this.wz / l, r = 0.62 + v * 0.09, fri = (c, n3) => !stup(w2, m.x + (x * c - z * n3) * r, m.z + (z * c + x * n3) * r, m.y, 4.7);
    if (fri(1, 0)) return;
    for (const [c, n3] of [[0.64, 0.77], [0.64, -0.77], [0, 1], [0, -1]]) if (fri(c, n3)) {
      this.wx = (x * c - z * n3) * 0.8;
      this.wz = (z * c + x * n3) * 0.8;
      this.wr = false;
      return;
    }
    this.wx = this.wz = 0;
  }
  /** Vill gå åt det hållet i världen. */
  go(dx, dz, run = false) {
    this.wx = dx;
    this.wz = dz;
    this.wr = run;
  }
  look(yaw, pitch, rate = 7) {
    this.ly = yaw;
    this.lp = pitch;
    this.lr = rate;
  }
  lookAt(x, y, z, rate = 7) {
    const e = this.w.eye(this.a);
    this.look(yawTo(e.x, e.z, x, z), Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)), rate);
  }
  /** Hur många radianer blicken har kvar till punkten. */
  off(x, z) {
    return Math.abs(wrapAngle(yawTo(this.a.mv.x, this.a.mv.z, x, z) - this.a.yaw));
  }
  /** amne = samma ämne sägs inte igen inom gap sekunder, även om orden är andra */
  say(txt, gap = 25, tone = "info", amne = txt) {
    const { w: w2, a } = this;
    if (w2.t - this.sayT < 2.5 || !w2.players(a.team).some((p) => !p.bot)) return;
    const M = this.mind.said;
    if ((M.get(amne) ?? -99) > w2.t - gap) return;
    M.set(amne, w2.t);
    this.sayT = w2.t;
    w2.team(a.team, txt, tone, a.name.replace(/\*$/, ""));
  }
  /** Tar en uppgift för laget så att två bottar inte gör samma sak. */
  claim(k, s = 20) {
    const c = this.mind.claims, o2 = c.get(k);
    if (o2 && o2.by !== this.a.id && o2.t > this.w.t && this.w.actors.has(o2.by)) return false;
    c.set(k, { by: this.a.id, t: this.w.t + s });
    return true;
  }
  drop(k) {
    const o2 = this.mind.claims.get(k);
    if (o2?.by === this.a.id) this.mind.claims.delete(k);
  }
  /** Glöm något som inte gick en stund. */
  shun(k, s = 60) {
    this.bad.set(k, this.w.t + s);
  }
  shunned(k) {
    return (this.bad.get(k) ?? 0) > this.w.t;
  }
  start(n3, pr, g, hold = pr) {
    if (this.task) this.quit();
    this.task = g;
    this.name = n3;
    this.pr = hold;
    this.since = this.w.t;
    this.path = null;
    this.trace("\u2192 " + n3);
  }
  quit() {
    const t = this.task;
    this.task = null;
    this.pr = 0;
    this.name = "";
    try {
      t?.return(false);
    } catch {
    }
    if (this.a.open) command(this.w, this.a, "close", []);
    if (this.a.act && this.a.act.k !== "heal") this.a.act = null;
  }
  bt = -1;
  /** Överst i varje slinga med val: minst ett steg i världen per varv, så att inget beslut kan snurra för evigt. */
  *beat() {
    if (this.bt === this.w.tick) yield;
    this.bt = this.w.tick;
    return true;
  }
  *wait(s, f) {
    const t = this.w.t + s;
    while (this.w.t < t) {
      f?.();
      yield;
    }
    return true;
  }
  /** Står still och ser sig omkring. */
  *idle(s) {
    let y = this.a.yaw, t = 0;
    const e = this.w.t + s;
    while (this.w.t < e) {
      if (this.w.t > t) {
        t = this.w.t + this.rnd(1.2, 3);
        y = this.a.yaw + this.rnd(-1.4, 1.4);
      }
      this.look(y, 0, 2);
      yield;
    }
    return true;
  }
  // ---------- Syn ----------
  /** Ser boten den här personen just nu? */
  sees(b, max = SKILL.see[this.skill]) {
    const { w: w2, a } = this, d = this.dist(b.mv.x, b.mv.z);
    if (b.gone || b.st === DEAD || b.st === JAIL) return false;
    const quiet = (w2.night && !b.lamp && !b.car ? 0.62 : 1) * (b.mv.cr > 0.5 ? 0.65 : 1) * (a.flash > 0.4 ? 0 : 1);
    if (d > max * quiet) return false;
    const heard = b.noise > d * 1.25;
    if (d > 3.5 && !heard && !w2.facing(a, b.mv.x, b.mv.z, a.car ? -0.2 : 0.12)) return false;
    return w2.sees(a, b, max);
  }
  spot(b) {
    const { w: w2 } = this;
    if (this.foe !== b.id || !this.vis) this.first = Math.max(w2.t - (w2.t - this.seen < 2.5 && this.foe === b.id ? 0.4 : 0), this.first);
    if (this.foe !== b.id) this.first = w2.t;
    this.foe = b.id;
    this.vis = true;
    this.seen = w2.t;
    this.fx = b.mv.x;
    this.fy = b.mv.y;
    this.fz = b.mv.z;
  }
  target() {
    const b = this.foe ? this.w.actors.get(this.foe) : null;
    return b && !b.gone && b.st !== DEAD && b.st !== JAIL ? b : null;
  }
  // ---------- Fickor ----------
  n(k) {
    return count(this.a.inv, k);
  }
  /** Har saken i handen. Flyttar fram den till bältet om det behövs. */
  hold(k) {
    const { w: w2, a } = this;
    let i = a.inv.findIndex((s, j) => j < BELT && s?.k === k);
    if (i < 0) {
      const j = a.inv.findIndex((s, q) => q >= BELT && s?.k === k);
      if (j < 0) return false;
      i = this.freeBelt(k);
      if (!moveSlot(a.inv, j, a.inv, i, 0, () => true, () => true)) return false;
    }
    if (a.sel !== i) {
      command(w2, a, "sel", [i]);
      return false;
    }
    return a.draw <= 0;
  }
  freeBelt(k) {
    const I3 = this.a.inv;
    for (let i = 0; i < BELT; i++) if (!I3[i]) return i;
    const keep = (q) => GUNS[q] ? 9 : q === "cuffs" ? 8 : q === "bandage" || q === "medkit" ? 7 : q === "axe" || q === "pick" ? 5 : q === "plan" || q === "hammer" ? 5 : DEPLOY[q] ? 1 : ITEMS[q]?.cat === "tool" ? 4 : 2;
    let b = 0, bv = 99;
    for (let i = 0; i < BELT; i++) {
      const v = keep(I3[i].k);
      if (v < bv && I3[i].k !== k) {
        bv = v;
        b = i;
      }
    }
    return b;
  }
  mask(on) {
    const { a, w: w2 } = this, I3 = a.inv;
    if (on === (I3[S_MASK]?.k === "mask")) return;
    if (on) {
      const j = I3.findIndex((s, q) => q < MAIN && s?.k === "mask");
      if (j >= 0) command(w2, a, "mv", [0, j, 0, S_MASK, 0]);
    } else {
      const j = I3.findIndex((s, q) => q >= BELT && q < MAIN && !s);
      if (j >= 0) command(w2, a, "mv", [0, S_MASK, 0, j, 0]);
    }
  }
  /** Tar på sig väst och väska som ligger i fickan. */
  dress() {
    const { a, w: w2 } = this, I3 = a.inv;
    for (let j = 0; j < MAIN; j++) {
      const k = I3[j]?.k;
      if (k === "bag" && !I3[S_BAG]) command(w2, a, "mv", [0, j, 0, S_BAG, 0]);
      else if ((k === "vest1" || k === "vest2") && (!I3[S_VEST] || (I3[j].d ?? 50) > (I3[S_VEST].d ?? 0) + 15)) command(w2, a, "mv", [0, j, 0, S_VEST, 0]);
    }
  }
  /** Ur fickorna till det öppna förrådet. */
  put(k, n3 = 1e9) {
    const { a, w: w2 } = this, S3 = store(w2, a);
    if (!S3 || !S3.ok(0, k)) return 0;
    let m = 0;
    for (let i = 0; i < a.inv.length && m < n3; i++) {
      const q = a.inv[i];
      if (!q || q.k !== k || i === S_VEST || i === S_MASK || i === S_BAG) continue;
      const t = Math.min(q.n, n3 - m), left = addTo(S3.s, q.k, t, q.d, q.m), g = t - left;
      q.n -= g;
      m += g;
      if (q.n <= 0) a.inv[i] = null;
      if (left) break;
    }
    if (m) w2.mark(S3.d ? "D" : "C", S3.id);
    return m;
  }
  /** Ur det öppna förrådet till fickorna. */
  grab(k, n3 = 1e9) {
    const { a, w: w2 } = this, S3 = store(w2, a);
    if (!S3) return 0;
    let m = 0;
    for (let i = 0; i < S3.s.length && m < n3; i++) {
      const q = S3.s[i];
      if (!q || k && q.k !== k) continue;
      const t = Math.min(q.n, n3 - m), room = [...a.inv.keys()].filter((j) => j >= BELT && j < MAIN || j > S_BAG && a.inv[S_BAG]?.k === "bag"), left = addTo(a.inv, q.k, t, q.d, q.m, room), g = t - left;
      q.n -= g;
      m += g;
      if (q.n <= 0) S3.s[i] = null;
      if (left) break;
    }
    if (m) w2.mark(S3.d ? "D" : "C", S3.id);
    return m;
  }
  room() {
    let n3 = 0;
    for (let j = BELT; j < MAIN; j++) if (!this.a.inv[j]) n3++;
    return n3;
  }
  // ---------- Gå ----------
  mayPath() {
    if (pathTick.get(this.w) === this.w.tick) return false;
    pathTick.set(this.w, this.w.tick);
    return true;
  }
  /** Nästa delmål på en lång promenad: längs gatorna i stan, annars rakt fram. */
  leg(x, z) {
    const { w: w2 } = this, m = this.m, M = w2.m, d = this.dist(x, z);
    const mx = (m.x + x) / 2, mz = (m.z + z) / 2;
    if (inCity2(m.x, m.z) || inCity2(x, z) || inCity2(mx, mz)) {
      const p = roadPath(M, nearestNode(M, m.x, m.z), nearestNode(M, x, z));
      let b = 0;
      p.forEach((n3, i) => {
        const q2 = M.nav[n3];
        if (dist2(q2.x, q2.z, m.x, m.z) < 62) b = i;
      });
      if (b === 0 && p.length > 1 && dist2(M.nav[p[0]].x, M.nav[p[0]].z, m.x, m.z) < 14) b = 1;
      const q = M.nav[p[b] ?? 0];
      if (p.length && dist2(q.x, q.z, m.x, m.z) > 9) return [q.x, q.z];
    }
    const t = Math.min(1, 55 / d);
    return w2.grid.spot(m.x + (x - m.x) * t, m.z + (z - m.z) * t, 8) ?? [x, z];
  }
  *walk(x, z, r = 0.7, o2 = {}) {
    const { w: w2, a } = this, m = this.m;
    const end = w2.t + (o2.t ?? 14 + this.dist(x, z) * 0.5);
    let fails = 0, stuck = 0, ck = w2.t + 0.8, cx = m.x, cz = m.z, side = 0, sideT = 0;
    this.path = null;
    while (w2.t < end && a.st === OK) {
      if (a.car) {
        yield* this.alight();
        continue;
      }
      if (a.mv.tn) {
        if (!(yield* upp2(this, x, z, { stop: o2.stop, tick: o2.tick, run: o2.run }))) return false;
        this.path = null;
        continue;
      }
      const d = dist2(a.mv.x, a.mv.z, x, z);
      if (d <= r && (o2.y === void 0 || Math.abs(a.mv.y - o2.y) < 1.7)) return true;
      if (o2.stop?.()) return false;
      if (!this.path) {
        if (uppe(this)) {
          if (!(yield* ner(this, { stop: o2.stop, tick: o2.tick, bryt: o2.breach, run: o2.run, mot: [x, z] }))) {
            if (++fails > 2) return false;
            yield;
          }
          continue;
        }
        if (!this.mayPath()) {
          o2.tick?.();
          yield;
          continue;
        }
        const far = d > 75, [tx, tz] = far ? this.leg(x, z) : [x, z];
        const p = w2.grid.path(a.mv.x, a.mv.z, tx, tz, far ? 6e3 : 9e3, 2, a.team === COP, !!o2.breach);
        if (!p?.length || !w2.grid.full) {
          if (++fails > 3) return this.dist(x, z) <= r + 0.6;
          if (!p?.length) {
            const an = this.rnd(0, 6.28), e = w2.t + 0.5;
            while (w2.t < e) {
              this.go(Math.cos(an), Math.sin(an));
              o2.tick?.();
              yield;
            }
            continue;
          }
        }
        this.path = p;
        this.pi = 0;
      }
      const q = this.path[this.pi], dq = dist2(a.mv.x, a.mv.z, q[0], q[1]);
      if (dq < (this.pi === this.path.length - 1 ? Math.min(0.35, r) : 0.55)) {
        if (++this.pi >= this.path.length) this.path = null;
        if (this.path) continue;
        o2.tick?.();
        yield;
        continue;
      }
      if (w2.t > ck) {
        const mv = dist2(a.mv.x, a.mv.z, cx, cz);
        cx = a.mv.x;
        cz = a.mv.z;
        ck = w2.t + 0.8;
        if (mv < 0.45 && a.stun <= 0) {
          stuck++;
          if (stuck % 2) this.i.b |= B_JUMP;
          if (stuck >= 2) {
            side = w2.rng.sign();
            sideT = w2.t + 0.55;
          }
          if (stuck % 3 === 0) {
            this.path = null;
            w2.grid.dirty(a.mv.x, a.mv.z, 2);
            if (stuck >= 9) return false;
            continue;
          }
        } else stuck = Math.max(0, stuck - 1);
      }
      let dx = q[0] - a.mv.x, dz = q[1] - a.mv.z;
      if (w2.t < sideT) {
        const t = dx;
        dx += -dz * side * 1.4;
        dz += t * side * 1.4;
      }
      this.go(dx / dq, dz / dq, o2.run ?? d > 5);
      this.doors(dx, dz);
      o2.tick?.();
      yield;
    }
    return false;
  }
  /** Öppnar dörrar vi går mot. */
  doors(dx = 0, dz = 0) {
    const { w: w2, a } = this;
    if ((w2.tick + a.id) % 4) return;
    const X = a.mv.x, Z = a.mv.z, toward = (x, z) => (x - X) * dx + (z - Z) * dz > -0.3;
    w2.m.doors.forEach((q, i) => {
      if (Math.abs(q.x - X) > 1.9 || Math.abs(q.z - Z) > 1.9) return;
      const d = w2.doors[i];
      if (d.open || q.lock === "cell" || q.lock === "vault" || d.lock && a.team !== COP || !toward(q.x, q.z)) return;
      w2.setDoor(i, true);
    });
    for (const d of w2.deps.values()) if (d.team === a.team && !d.on && DEPLOY[d.k].use === "door" && DEPLOY[d.k].at !== "lucka") {
      const r = Math.max(1.9, DEPLOY[d.k].w * 0.5 + 0.7);
      if (Math.abs(d.x - X) < r && Math.abs(d.z - Z) < r && toward(d.x, d.z)) toggleDoor(w2, d, true);
    }
  }
  /** Fri ruta nära något, med fri väg mellan händerna och målet. */
  stand(x, y, z, r = 1.9, own3 = 0, fx = 0, fz = 0) {
    const { w: w2, a } = this, G2 = w2.grid;
    let b = null, bs = 1e9;
    const R3 = Math.ceil(r);
    for (let j = -R3; j <= R3; j++) for (let i = -R3; i <= R3; i++) {
      const cx = Math.floor(x) + i + 0.5, cz = Math.floor(z) + j + 0.5, d = dist2(cx, cz, x, z);
      if (d > r || d < 0.3) continue;
      const k = G2.idx(cx, cz);
      if (k < 0 || G2.cell(k) !== FREE) continue;
      const h = G2.h[k];
      if (Math.abs(h + 1 - y) > 2) continue;
      const ey = h + 1.35, l = Math.hypot(x - cx, y - ey, z - cz), hit = w2.col.raycast(cx, ey, cz, (x - cx) / l, (y - ey) / l, (z - cz) / l, l, F_MOVE, own3);
      if (hit && hit.t < l - 0.8) continue;
      const front = fx || fz ? ((cx - x) * fx + (cz - z) * fz) / d : 1;
      const s = Math.abs(d - 1.15) + dist2(cx, cz, a.mv.x, a.mv.z) * 0.04 + (1 - front) * 0.6;
      if (s < bs) {
        bs = s;
        b = [cx, cz];
      }
    }
    return b;
  }
  /** Går fram, vänder sig mot saken och gör handgreppet klart. */
  *use(k, id, x, y, z, r = 1.9, o2 = {}) {
    const { w: w2, a } = this;
    const G2 = w2.col.gangar.length ? w2.col.gangVid(x, y, z) : null;
    if (G2) {
      if (!(yield* tillI(this, G2, x, z, r * 0.8, { tick: o2.tick }))) return false;
    } else if (a.mv.tn && !(yield* upp2(this, x, z, { tick: o2.tick }))) return false;
    const e0 = w2.eye(a);
    const near4 = Math.hypot(e0.x - x, e0.z - z) < r && !a.car && Math.abs(y - a.mv.y - 1) < 2.05;
    let free = near4;
    if (near4) {
      const l = Math.hypot(x - e0.x, y - e0.y, z - e0.z), h = w2.col.raycast(e0.x, e0.y, e0.z, (x - e0.x) / l, (y - e0.y) / l, (z - e0.z) / l, l, F_MOVE, o2.own ?? 0);
      free = !h || h.t > l - 0.8;
    }
    if (!free && (uppe(this) || hogt(w2, x, y, z))) {
      if (!(yield* till(this, x, y, z, r, { own: o2.own, bryt: o2.breach, tick: o2.tick }))) return false;
    } else if (!free) {
      const s = this.stand(x, y, z, r, o2.own ?? 0, o2.fx ?? 0, o2.fz ?? 0);
      if (!(yield* this.walk(s?.[0] ?? x, s?.[1] ?? z, s ? 0.45 : r * 0.8, { tick: o2.tick, t: o2.t, breach: o2.breach }))) return false;
    }
    const t = w2.t + 1.5;
    while (w2.t < t) {
      this.lookAt(x, y, z, 8);
      if (this.off(x, z) < 0.25) break;
      yield;
    }
    return yield* this.act(k, id, () => this.lookAt(x, y, z));
  }
  /** Gör handgreppet där vi står och väntar tills det är klart. */
  *act(k, id, tick) {
    const { w: w2, a } = this;
    if (!startUse(w2, a, k, id, true)) return false;
    if (!a.act) {
      yield;
      return true;
    }
    const dur = a.act.dur;
    let last3 = 0;
    while (a.act && a.act.k === k) {
      last3 = a.act.t;
      tick?.();
      yield;
    }
    return last3 > dur - 0.1;
  }
  *open(d) {
    const f = DEPLOY[d.k];
    return yield* this.use("open", d.id, d.x, d.y + Math.min(1.1, f.h * 0.6), d.z, 2, { own: d.id, fx: Math.sin(d.yaw), fz: Math.cos(d.yaw) });
  }
  // ---------- Bil ----------
  car() {
    return this.a.car ? this.w.cars.get(this.a.car) : void 0;
  }
  *alight() {
    const { w: w2, a } = this;
    const t = w2.t + 6;
    while (a.car) {
      const c = this.car();
      if (!c || a.seat !== 0 || Math.hypot(c.vx, c.vz) < 1.6 || w2.t > t) {
        if (c && a.seat === 0 && c.siren) command(w2, a, "siren", []);
        command(w2, a, "exit", []);
        yield;
        continue;
      }
      this.i.mz = carSpeed(c) > 0 ? -1 : 0.6;
      this.i.b |= B_JUMP;
      yield;
    }
    return true;
  }
  usable(c) {
    const cop = this.a.team === COP;
    return c.hp > CARS[c.k].hp * 0.22 && c.burn <= 0 && !c.flat && c.k !== "armored" && !CARS[c.k].two && c.y > WATER_Y + 0.4 && (cop ? !c.lock || c.team === COP : !c.lock && c.team !== COP) && Math.hypot(c.vx, c.vz) < 2 && !this.shunned("car" + c.id);
  }
  /** Närmaste bil som går att ta. */
  findCar(max = 45) {
    let b = null, bd = max;
    for (const c of this.w.cars.values()) {
      if (c.seats[0] || c.ev || !this.usable(c)) continue;
      const d = this.dist(c.x, c.z) - (c.team === this.a.team ? 12 : 0) + (c.k === "epa" ? 10 : 0);
      if (d < bd && (this.mind.claims.get("car" + c.id)?.t ?? 0) < this.w.t) {
        bd = d;
        b = c;
      }
    }
    return b;
  }
  *board(c, seat = 0) {
    const { w: w2, a } = this, D7 = CARS[c.k];
    if (a.car === c.id) return true;
    this.claim("car" + c.id, 25);
    for (let q = 0; q < 2; q++) {
      const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), s = (seat === 1 ? -1 : 1) * (q ? -1 : 1), p = [c.x + fz * (D7.hw + 0.7) * s, c.z - fx * (D7.hw + 0.7) * s];
      if (!(yield* this.walk(p[0], p[1], 0.8, { t: 6 + this.dist(p[0], p[1]) * 0.45, stop: () => Math.hypot(c.vx, c.vz) > 5 || seat === 0 && !!c.seats[0] && c.seats[0] !== a.id })) && this.dist(c.x, c.z) > 3) continue;
      if (c.hp <= 0 || Math.hypot(c.vx, c.vz) > 4 || this.dist(c.x, c.z) > D7.hl + 2) continue;
      const st = c.seats[seat] ? c.seats.indexOf(0) : seat;
      if (st < 0) return false;
      if (w2.enterCar(a, c, st)) {
        yield;
        return true;
      }
    }
    this.shun("car" + c.id, 90);
    return false;
  }
  *drive(x, z, r = 9, o2 = {}) {
    return yield* driveTo(this, x, z, r, o2);
  }
  /** Tar sig dit på bästa sätt: bil om det är långt, annars till fots. */
  *travel(x, z, r = 2, o2 = {}) {
    const { w: w2, a } = this;
    for (let q = 0; q < 3; q++) {
      const d = this.dist(x, z), R3 = onRoad(w2.m, x, z), foot2 = dist2(R3.x, R3.z, x, z);
      let c = this.car();
      if (!o2.walk && a.seat === 0 && c && d > 28 + foot2 * 0.5) {
        if (o2.siren && !c.siren) command(w2, a, "siren", []);
        yield* this.drive(R3.x, R3.z, o2.park ?? 7, { fast: o2.fast, stop: o2.stop });
        if (o2.stop?.()) return false;
        if (a.car) yield* this.alight();
        continue;
      }
      if (!o2.walk && !a.car && d > 95 && d > foot2 * 1.4) {
        c = this.findCar(d > 200 ? 70 : 42) ?? void 0;
        if (c && (yield* this.board(c))) continue;
      }
      if (yield* this.walk(x, z, r, { tick: o2.tick, stop: o2.stop })) return true;
      if (o2.stop?.() || a.st !== OK) return false;
    }
    return this.dist(x, z) < r + 1;
  }
  // ---------- Strid ----------
  /** Bästa skjutvapnet för avståndet, om det finns skott. */
  gun(d, taser = false) {
    const I3 = this.a.inv;
    let b = "", bs = -1;
    for (let i = 0; i < I3.length; i++) {
      const s = I3[i];
      const g = s && GUNS[s.k];
      if (!g || s.k === "taser" !== taser) continue;
      const am = (s.d ?? 0) + count(I3, g.ammo);
      if (am <= 0) continue;
      const fall = g.min + (1 - g.min) * clamp(1 - (d - g.r0) / (g.r1 - g.r0), 0, 1), acc2 = clamp((0.5 / Math.max(1, d) + 4e-3) / (g.ads + 8e-3), 0.12, 1);
      const v = g.dmg * g.pellets * fall * acc2 * Math.min(6, g.rpm / 60) * ((s.d ?? 0) > 0 ? 1 : 0.55);
      if (v > bs) {
        bs = v;
        b = s.k;
      }
    }
    return b;
  }
  /** Siktar och skjuter på målet detta steg. Rör inte benen. */
  shoot(b, o2 = {}) {
    const { w: w2, a, i } = this, s = this.skill, d = Math.max(0.6, this.dist(b.mv.x, b.mv.z));
    const k = this.gun(d, o2.taser), g = GUNS[k];
    if (!g) {
      this.melee(b);
      return;
    }
    const h = b.hist, lag = w2.t - SKILL.lag[s];
    let X = b.mv.x, Y = b.mv.y, Z = b.mv.z;
    for (let q = h.length - 5; q >= 0; q -= 5) if (h[q] <= lag) {
      X = h[q + 1];
      Y = h[q + 2];
      Z = h[q + 3];
      break;
    }
    if (b.car) {
      const e2 = w2.eye(b);
      X = e2.x;
      Y = e2.y - 0.25;
      Z = e2.z;
    } else Y += b.st === DOWN ? 0.3 : bodyH(b.mv.cr) * (s === 2 && d < 26 ? 0.8 : 0.66);
    const on = w2.t - this.first, sig = SKILL.noise[s] * (1 + 1.3 * Math.exp(-on / 0.9)) * (1 + Math.min(1.2, Math.hypot(b.mv.vx, b.mv.vz) / 8)) * (a.hurtT < 0.5 ? 1.35 : 1), e = Math.exp(-TICK / 0.35), n3 = Math.sqrt(1 - e * e);
    this.nx = this.nx * e + sig * n3 * w2.rng.gauss();
    this.ny = this.ny * e + sig * 0.7 * n3 * w2.rng.gauss();
    const ey = w2.eye(a), yw = yawTo(ey.x, ey.z, X, Z), pt2 = Math.atan2(Y - ey.y, Math.hypot(X - ey.x, Z - ey.z));
    this.look(yw + this.nx, pt2 + this.ny, SKILL.turn[s]);
    if (!this.hold(k)) return;
    const it = a.inv[a.sel];
    if (!it || a.rel > 0) return;
    if ((it.d ?? 0) <= 0) {
      i.b |= B_RELOAD;
      return;
    }
    if (d > 7 && !a.car) i.b |= B_AIM;
    if (o2.hold || on < SKILL.react[s] || !this.vis || Math.abs(wrapAngle(yw - a.ay)) > 0.07 + 0.35 / d) {
      this.burst = 0;
      return;
    }
    if (o2.taser && d > 9.6) return;
    if (this.mate(b, d)) return;
    if (g.auto) {
      if (this.burst > 0) {
        this.burst -= TICK;
        i.b |= B_FIRE;
        if (this.burst <= 0) this.shotT = w2.t + this.rnd(0.18, 0.55 - s * 0.12) + d * 6e-3;
      } else if (w2.t > this.shotT) this.burst = d < 9 ? this.rnd(0.35, 0.7) : this.rnd(0.12, 0.36);
    } else if (w2.t > this.shotT && !(a.b & B_FIRE)) {
      i.b |= B_FIRE;
      this.shotT = w2.t + 60 / g.rpm * this.rnd(1.1, 2.1 - s * 0.35) + (d > 22 ? this.rnd(0.05, 0.25) : 0);
    }
  }
  /** Står en lagkamrat eller civil i skottlinjen? */
  mate(b, d) {
    const { w: w2, a } = this, yx = fwdX(a.ay), yz = fwdZ(a.ay);
    for (const q of w2.actors.values()) {
      if (q === a || q === b || q.gone || q.st !== OK || (q.kind === "pl" ? q.team !== a.team : a.team !== COP)) continue;
      const dx = q.mv.x - a.mv.x, dz = q.mv.z - a.mv.z, f = dx * yx + dz * yz;
      if (f > 0.4 && f < d - 0.5 && Math.abs(dx * yz - dz * yx) < 0.42) return true;
    }
    return false;
  }
  melee(b) {
    const { a, i } = this, k = a.team === COP ? "baton" : ["bat", "axe", "knife", "pick", "hammer", "rock"].find((q) => this.n(q)) ?? "";
    this.lookAt(b.mv.x, b.mv.y + 1.2, b.mv.z, 9);
    if (k && !this.hold(k)) return;
    const m = MELEE[k] ?? MELEE[""];
    if (this.dist(b.mv.x, b.mv.z) < m.reach + 0.1 && this.off(b.mv.x, b.mv.z) < 0.5) i.b |= B_FIRE;
  }
  reload() {
    const it = this.a.inv[this.a.sel], g = it && GUNS[it.k];
    if (g && (it.d ?? 0) < g.mag && count(this.a.inv, g.ammo) > 0 && this.a.rel <= 0) this.i.b |= B_RELOAD;
  }
  /** Sidsteg i strid, med lagom avstånd för vapnet. */
  dance(b, ideal) {
    const { w: w2, a } = this, d = this.dist(b.mv.x, b.mv.z) || 1;
    if (w2.t > this.strafeT) {
      this.strafeT = w2.t + this.rnd(0.5, 1.5);
      this.strafe = w2.rng.sign() * (w2.rng.chance(0.2) ? 0 : 1);
    }
    const ux = (b.mv.x - a.mv.x) / d, uz = (b.mv.z - a.mv.z) / d, f = d > ideal + 3 ? 1 : d < ideal - 3 ? -0.8 : 0;
    this.go(ux * f - uz * this.strafe * 0.8, uz * f + ux * this.strafe * 0.8, false);
    if (this.skill === 2 && d > 14 && this.strafe === 0) this.i.b |= B_CROUCH;
  }
  /** Närmaste plats där fienden inte kan se oss. */
  cover(x, y, z, max = 12) {
    const { w: w2, a } = this, G2 = w2.grid;
    let b = null, bs = 1e9;
    for (let q = 0; q < 22; q++) {
      const an = q / 11 * Math.PI + (q > 10 ? 0.28 : 0), r = q < 11 ? 4.5 : max * 0.85, X = a.mv.x + Math.cos(an) * r, Z = a.mv.z + Math.sin(an) * r, k = G2.idx(X, Z);
      if (k < 0 || G2.cell(k) !== FREE) continue;
      const h = G2.h[k];
      if (Math.abs(h - a.mv.y) > 2 || w2.col.los(x, y + 1.6, z, X, h + 1.2, Z, F_SIGHT)) continue;
      const s = r - dist2(X, Z, x, z) * 0.25;
      if (s < bs) {
        bs = s;
        b = [X, Z];
      }
    }
    return b;
  }
  /** Lägger om sår. */
  *heal(to = 80) {
    const { w: w2, a } = this;
    while (a.hp < to && a.st === OK) {
      yield* this.beat();
      const k = a.hp < 45 && this.n("medkit") ? "medkit" : this.n("bandage") ? "bandage" : this.n("medkit") ? "medkit" : "";
      if (!k) return false;
      const t = w2.t + 3;
      while (!this.hold(k) && w2.t < t) yield;
      this.i.b |= B_FIRE;
      yield;
      yield;
      if (a.act?.k !== "heal") {
        if (w2.t > t) return false;
        continue;
      }
      while (a.act?.k === "heal") yield;
    }
    return true;
  }
  /** Slår på något tills det går sönder: dörr eller vägg. */
  *smash(x, y, z, gone, max = 45, tick) {
    const { w: w2, a } = this, end = w2.t + max;
    while (w2.t < end && a.st === OK && !gone()) {
      if (tick?.()) return false;
      const k = this.n("ram") ? "ram" : this.n("pump") && this.n("a12") ? "pump" : this.n("axe") ? "axe" : a.team === COP ? "baton" : "rock";
      this.lookAt(x, y, z, 8);
      const ok = this.hold(k);
      if (this.dist(x, z) > 1.75) this.go(x - a.mv.x, z - a.mv.z);
      else if (ok && this.off(x, z) < 0.3) {
        if (GUNS[k]) {
          if ((a.inv[a.sel]?.d ?? 0) <= 0) this.i.b |= B_RELOAD;
          else if (!(a.b & B_FIRE)) this.i.b |= B_FIRE;
        } else this.i.b |= B_FIRE;
      }
      yield;
    }
    return gone();
  }
};

// src/shared/sim/bottak.ts
var har2 = (b) => {
  const m = b.a.mv;
  return plats3(b.w, m.x, m.y, m.z);
};
var paTaket = (b) => !b.a.car && !b.a.mv.tn && ovan(har2(b));
function* overTak(b, x, y, z, o2 = {}, r = 0.45) {
  const { a } = b, m = a.mv;
  for (let n3 = 0; n3 < 7; n3++) {
    const d = b.dist(x, z);
    if (d <= r && Math.abs(m.y - y) < 1.5) return true;
    if (o2.stop?.() || a.st !== OK) return false;
    const P2 = yield* sok(b, d < 11 ? (X, Y, Z) => dist2(X, Z, x, z) < r && Math.abs(Y - y) < 1.5 : (X, _Y, Z) => dist2(X, Z, x, z) < d - 8, { x, y: y + 1, z }, { ...o2, kant: true });
    if (!P2 || !(yield* folj(b, P2, o2))) return b.dist(x, z) <= r + 0.3 && Math.abs(m.y - y) < 1.5;
  }
  return false;
}
function* ta(b, q, o2) {
  const { w: w2, a } = b, m = a.mv, v = vagar(w2)[q.v], till2 = q.upp ? v.b : v.a, P2 = (l) => l.map(([x, y, z]) => ({ x, y, z }));
  switch (v.k) {
    case "lina": {
      if (!q.mitt) {
        const t0 = w2.t;
        while (w2.t - t0 < 9 && (!linLedig(w2, v.i) || w2.t - t0 < 1.4 && (b.off(v.b[0], v.b[2]) > 0.35 || Math.hypot(m.vx, m.vz) > 1.2))) {
          if (o2.stop?.() || a.st !== OK) return false;
          b.lookAt(v.b[0], v.b[1] + 1, v.b[2], 8);
          if (b.dist(v.a[0], v.a[2]) > 0.3) {
            b.go(v.a[0] - m.x, v.a[2] - m.z);
            b.i.b |= B_WALK;
          }
          yield;
        }
        if (!startUse(w2, a, "lina", v.i, true)) return false;
        while (a.act?.k === "lina") yield;
      }
      while (a.st === OK && (m.lad >= LINA || !m.gr)) yield;
      return a.st === OK && dist2(m.x, m.z, v.b[0], v.b[2]) < 5;
    }
    case "bro":
      return yield* folj(b, P2([till2]), o2);
    case "trappa": {
      const l = [...v.via, v.b];
      if (!q.upp) l.reverse();
      if (!q.mitt) return yield* folj(b, P2(l), o2);
      let k = 0, bd = 1e9;
      l.forEach((p, i) => {
        const d = dist2(p[0], p[2], m.x, m.z) + Math.abs(p[1] - m.y) * 2;
        if (d < bd) {
          bd = d;
          k = i;
        }
      });
      return yield* folj(b, P2(l.slice(k)), o2);
    }
    case "stege": {
      const s = karta(w2).s[q.v];
      return !!s && (yield* klattra2(b, { x: till2[0], y: till2[1], z: till2[2], s, upp: q.upp }, o2));
    }
  }
}
function* taLeder(b, R3, o2 = {}) {
  const { w: w2, a } = b;
  for (const q of R3) {
    const v = vagar(w2)[q.v], p = q.upp ? v.a : v.b, t = q.upp ? v.fran : v.till;
    if (a.st !== OK || o2.stop?.()) return false;
    if (!q.mitt) {
      if (t >= 0) {
        if (!(yield* overTak(b, p[0], p[1], p[2], o2, 0.3))) return false;
      } else {
        if (b.dist(p[0], p[2]) > 60 && !(yield* b.travel(p[0], p[2], 5, { fast: true, stop: o2.stop }))) return false;
        if (!(yield* b.walk(p[0], p[2], 0.5, { run: o2.run, stop: o2.stop, tick: o2.tick }))) return false;
      }
    }
    b.trace(`${v.k} ${q.v} ${q.upp ? "upp" : "ner"} mot ${takNamn(w2.m, q.upp ? v.till : v.fran)}`);
    if (!(yield* ta(b, q, o2))) return false;
    b.mem.takv = q.v;
    b.mem["tv" + q.v] = w2.t;
  }
  return true;
}
function kanda(b) {
  const { w: w2, a } = b, o2 = [];
  if (b.foe && w2.t - b.seen < 60) o2.push({ x: b.fx, y: b.fy, z: b.fz });
  for (const c of w2.players(a.team === COP ? 1 : COP)) if (c.id !== b.foe && c.st === OK && b.dist(c.mv.x, c.mv.z) < 45 && w2.sees(a, c, 45)) o2.push(c.mv);
  return o2;
}
var faror = (b, r = 11, k = 14) => b.a.team === COP ? [] : kanda(b).map((p) => ({ x: p.x, y: p.y, z: p.z, r, k }));
function* bytTak(b, x, y, z, o2 = {}) {
  const { w: w2, a } = b;
  for (let n3 = 0; n3 < 4; n3++) {
    const m = a.mv, S4 = har2(b), T2 = y === void 0 ? { t: -1, v: -1 } : plats3(w2, x, y, z);
    if (S4.v < 0 && S4.t === T2.t) return true;
    if (T2.v >= 0 && S4.v === T2.v) return true;
    if (a.st !== OK || o2.stop?.()) return false;
    if (!m.gr && m.lad <= 0) {
      yield;
      n3--;
      if (m.y < -20) return false;
      continue;
    }
    const R3 = rutt(w2, S4, m.x, m.z, { t: T2.t, ...x === void 0 ? {} : { x, z } }, faror(b), (v) => b.shunned("led" + v));
    if (!R3) {
      b.trace(`ingen v\xE4g fr\xE5n ${takNamn(w2.m, S4.t)} till ${takNamn(w2.m, T2.t)}`);
      return false;
    }
    const f = b.mem.takv;
    if (yield* taLeder(b, R3, o2)) continue;
    if (o2.stop?.() || a.st !== OK) return false;
    const q = R3.find((r) => r.v !== f) ?? R3[0];
    if (q) b.shun("led" + q.v, 30);
    yield;
  }
  const S3 = har2(b);
  return S3.v < 0 && S3.t === (y === void 0 ? -1 : plats3(w2, x, y, z).t);
}
function flyktUpp(b) {
  const { w: w2, a } = b;
  if (a.car || a.mv.tn || a.hp < 25 || b.shunned("takflykt") || !inCity2(a.mv.x, a.mv.z)) return -1;
  const P2 = kanda(b);
  let o2 = -1, bs = 1e9;
  vagar(w2).forEach((v, i) => {
    if (v.fran >= 0 || v.k === "lina" || b.shunned("led" + i)) return;
    const d = b.dist(v.a[0], v.a[2]);
    if (d > 30) return;
    const t = w2.m.tak.tak[v.till];
    if (t.b?.style === "modern" && t.b.h > 14 && t.x < -90) return;
    if (!vagar(w2).some((q, j) => j !== i && (q.fran === v.till || q.till === v.till && q.k !== "lina"))) return;
    let c = 60;
    for (const p of P2) c = Math.min(c, dist2(p.x, p.z, v.a[0], v.a[2]));
    if (c < d + (v.k === "trappa" ? 6 : [6, 10, 14][b.skill])) return;
    const s = d - Math.min(30, c) * 0.35 - (v.k === "trappa" ? 4 : 0);
    if (s < bs) {
      bs = s;
      o2 = i;
    }
  });
  return o2;
}
function vidare(b) {
  const { w: w2, a } = b, S3 = har2(b), P2 = kanda(b), K = karta(w2), T2 = tider(w2, S3, a.mv.x, a.mv.z, faror(b, 12, 20), (v) => b.shunned("led" + v));
  let o2 = -1, bs = -1e9;
  K.A.forEach((e, i) => {
    const c = T2.d[i];
    if (c > 34 || !T2.satt[i] || e.t === S3.t && S3.v < 0) return;
    let n3 = 50;
    for (const p of P2) n3 = Math.min(n3, Math.hypot(p.x - e.x, p.z - e.z, (p.y - e.y) * 0.8));
    const s = n3 - c * 1.7 + (vagar(w2)[e.v].k === "lina" ? 7 : 0) + (e.t < 0 ? 2 : 0) - ((b.mem["tv" + e.v] ?? -99) > w2.t - 45 ? 13 : 0) + b.rnd(0, 6);
    if (s > bs) {
      bs = s;
      o2 = i;
    }
  });
  return o2 < 0 ? null : leder(T2, o2);
}
function* gom(b) {
  const { w: w2 } = b, S3 = har2(b), A = karta(w2).A.filter((e) => e.t === S3.t), dold = (x, y, z) => !w2.col.los(b.fx, b.fy + 1.6, b.fz, x, y + 0.9, z, F_SIGHT) && !A.some((e) => dist2(e.x, e.z, x, z) < 2.6) && plats3(w2, x, y, z).t === S3.t && ![0, 1, 2, 3].some((k) => stup(w2, x + [1, -1, 0, 0][k], z + [0, 0, 1, -1][k], y));
  if (S3.v >= 0) return false;
  const P2 = yield* sok(b, dold, null, { kant: true, stop: () => b.vis });
  return !!P2 && (yield* folj(b, P2, { run: true, kant: true, stop: () => b.vis }));
}
function* undanTak(b) {
  const { w: w2, a } = b, t0 = w2.t, lugn = b.rnd(14, 24);
  let gomd = false, blick = 0;
  while (a.st === OK && w2.t - t0 < 100) {
    yield* b.beat();
    if (!paTaket(b)) return false;
    const hot = b.vis || w2.t - b.seen < 2;
    if (hot) {
      gomd = false;
      const R3 = vidare(b);
      if (!R3) {
        if (b.vis) b.lookAt(b.fx, b.fy + 1.2, b.fz);
        yield;
        continue;
      }
      const v = vagar(w2)[R3[0].v];
      if (v.k === "lina") b.say("Jag tar linan!", 30, "bad", "taklina");
      else b.say(`Jag \xE4r p\xE5 ${takNamn(w2.m, har2(b).t)}. Forts\xE4tter \xF6ver taken.`, 40, "bad", "takflykt");
      const mot2 = () => {
        const q = b.target();
        if (!b.vis || !q || a.mv.lad > 0) return false;
        const e = R3.at(-1), n3 = vagar(w2)[e.v], p = e.upp ? n3.b : n3.a, d = b.dist(q.mv.x, q.mv.z);
        return d < 9 && Math.abs(q.mv.y - a.mv.y) < 3 && dist2(q.mv.x, q.mv.z, p[0], p[2]) < b.dist(p[0], p[2]) - 2;
      };
      if (!(yield* taLeder(b, R3, { run: true, kant: true, stop: mot2 })) && !b.vis) b.shun("led" + R3[0].v, 15);
      continue;
    }
    if (w2.t - b.seen > lugn && a.hurtT > 6) return true;
    if (!gomd) {
      gomd = true;
      if (yield* gom(b)) b.say("Jag ligger l\xE5gt h\xE4r uppe tills det lugnat sig.", 60, "crime", "takgom");
      continue;
    }
    if (w2.t > blick) {
      blick = w2.t + b.rnd(1.2, 2.6);
      b.mem.gy = b.rnd(-0.9, 0.9);
    }
    if (a.hp < 70 && b.n("bandage") + b.n("medkit") > 0 && w2.t - b.seen > 4) {
      yield* b.heal(80);
      continue;
    }
    b.i.b |= B_CROUCH;
    b.look(Math.atan2(-(b.fx - a.mv.x), -(b.fz - a.mv.z)) + (b.mem.gy ?? 0), 0, 3);
    yield;
  }
  return a.st === OK;
}
var malPlats = (b) => plats3(b.w, b.fx, b.fy, b.fz);
var takJakt = (b) => !b.a.car && !b.a.mv.tn && !b.shunned("takjakt") && (paTaket(b) || b.foe !== 0 && ovan(malPlats(b)));
function lyssna(b, q) {
  const { w: w2, a } = b;
  if (b.vis) return;
  for (const c of w2.players(a.team)) {
    const k = c.ai;
    if (c === a || c.st !== OK || !c.bot || !k || k.foe !== q.id || k.seen <= b.seen + 0.5) continue;
    b.seen = k.seen - 0.3;
    b.fx = k.fx;
    b.fy = k.fy;
    b.fz = k.fz;
  }
  const d = Math.hypot(q.mv.x - a.mv.x, q.mv.y - a.mv.y, q.mv.z - a.mv.z);
  if (q.st === OK && !q.car && q.noise > d * 1.1 && w2.t - b.seen > 0.8) {
    b.seen = w2.t - 0.8;
    b.fx = q.mv.x + b.rnd(-1, 1);
    b.fy = q.mv.y;
    b.fz = q.mv.z + b.rnd(-1, 1);
  }
}
var hanger = (b, q) => !q.car && !q.mv.tn && (q.mv.lad > 0 || !q.mv.gr) && Math.abs(q.mv.y - b.a.mv.y) > 2.2 && plats3(b.w, q.mv.x, q.mv.y, q.mv.z).v >= 0;
function* underStegen(b, q) {
  const { w: w2, a } = b, v = vagar(w2)[plats3(w2, q.mv.x, q.mv.y, q.mv.z).v];
  if (!v || paTaket(b)) {
    b.lookAt(q.mv.x, q.mv.y + 1, q.mv.z);
    yield;
    return true;
  }
  const dx = v.a[0] - v.b[0], dz = v.a[2] - v.b[2], l = Math.sqrt(dx * dx + dz * dz) || 1, n3 = b.mind.claims.get("fot" + q.id)?.by === a.id || b.claim("fot" + q.id, 6) ? 0.4 : -1.5, s = w2.grid.spot(v.a[0] + dx / l * 1.3 - dz / l * n3, v.a[2] + dz / l * 1.3 + dx / l * n3, 3) ?? [v.a[0], v.a[2]], stop = () => q.st !== OK || !hanger(b, q) || b.vis && q.stun < 0.3;
  if (b.dist(s[0], s[1]) > 0.7) yield* b.walk(s[0], s[1], 0.6, { run: true, t: 5, stop });
  const t = w2.t + 4;
  while (w2.t < t && !stop()) {
    b.lookAt(q.mv.x, q.mv.y + 1, q.mv.z, 7);
    yield;
  }
  return true;
}
function* jagaTak(b, q) {
  const { w: w2, a } = b, m = a.mv, S3 = har2(b), T2 = malPlats(b), k = "tak" + q.id, nara2 = () => b.vis && b.dist(q.mv.x, q.mv.z) < 7.5 && Math.abs(q.mv.y - m.y) < 2.5, bytt = () => {
    lyssna(b, q);
    return nara2() || malPlats(b).t !== T2.t || w2.t - b.seen > 32;
  };
  if (S3.v < 0 && S3.t === T2.t) {
    b.claim(k, 12);
    const X = b.fx, Y = b.fy, Z = b.fz;
    if (b.dist(X, Z) > 1.8) {
      if (!(yield* overTak(b, X, Y, Z, { run: true, stop: () => bytt() || dist2(X, Z, b.fx, b.fz) > 3 }, 1.4)) && !bytt() && dist2(X, Z, b.fx, b.fz) <= 3) b.shun("takjakt", 6);
      return true;
    }
    const e = w2.t + b.rnd(1.2, 2.2), g = a.yaw;
    while (w2.t < e) {
      if (bytt() || dist2(X, Z, b.fx, b.fz) > 3) return true;
      b.look(g + Math.sin((w2.t - e) * 2.4) * 1.9, -0.05, 5);
      yield;
    }
    const A = karta(w2).A.map((p, i) => ({ p, i })).filter(({ p, i }) => p.t === S3.t && p.v !== b.mem.takv && !b.shunned("gis" + p.v) && !(vagar(w2)[p.v].k === "lina" && i & 1)).map((r) => ({ ...r, v: b.rnd(0.4, 1) / (4 + dist2(r.p.x, r.p.z, X, Z)) })).sort((r, s) => s.v - r.v)[0];
    if (!A) {
      b.seen = -99;
      return true;
    }
    b.shun("gis" + A.p.v, 25);
    const o2 = karta(w2).A[A.i ^ 1];
    b.fx = o2.x;
    b.fy = o2.y + 0.05;
    b.fz = o2.z;
    return true;
  }
  if (ovan(T2) && !ovan(S3) && !b.claim(k, 14)) return yield* vakt(b, q, T2, bytt);
  b.claim(k, 14);
  if (ovan(T2)) b.say(`Misst\xE4nkt p\xE5 ${takNamn(w2.m, T2.t)}! Jag kl\xE4ttrar efter.`, 30, "cop", "takjakt");
  const ok = yield* bytTak(b, b.fx, b.fy, b.fz, { run: true, stop: bytt, tick: () => b.claim(k, 14) });
  if (!ok && !bytt()) b.shun("takjakt", 8);
  return ok;
}
function* vakt(b, q, T2, bytt) {
  const { w: w2 } = b, K = karta(w2), D7 = tider(w2, T2, b.fx, b.fz), kol = w2.players(COP).map((c) => c.ai?.mem?.takv ?? -1);
  let o2 = -1, bs = 1e9;
  K.A.forEach((e2, i) => {
    if (e2.t >= 0 || !D7.satt[i]) return;
    const c = D7.d[i] + b.dist(e2.x, e2.z) * 0.12 + (kol.includes(e2.v) ? 7 : 0);
    if (c < bs) {
      bs = c;
      o2 = i;
    }
  });
  if (o2 < 0) {
    b.shun("takjakt", 10);
    return false;
  }
  const e = K.A[o2], v = vagar(w2)[e.v], dx = v.a[0] - v.b[0], dz = v.a[2] - v.b[2], l = Math.sqrt(dx * dx + dz * dz) || 1, s = w2.grid.spot(e.x + dx / l * 3.2, e.z + dz / l * 3.2, 3) ?? [e.x, e.z];
  b.say(`Jag vaktar ${v.k === "trappa" ? "trappan" : "stegen"} ner fr\xE5n ${takNamn(w2.m, e.t < 0 ? v.till : e.t)}.`, 30, "cop", "takvakt");
  const slut = () => {
    lyssna(b, q);
    return b.vis && Math.abs(q.mv.y - b.a.mv.y) < 2.5 || w2.t - b.seen > 32;
  };
  if (b.dist(s[0], s[1]) > 1.6 && !(yield* b.walk(s[0], s[1], 1.4, { run: true, stop: slut }))) {
    if (!slut()) b.shun("takjakt", 5);
    return true;
  }
  const X = b.fx, Z = b.fz, t = w2.t + 12;
  while (w2.t < t && !slut() && dist2(X, Z, b.fx, b.fz) < 9 && !(bytt() && malPlats(b).t < 0)) {
    const y = 1.4 + (Math.sin(w2.t * 0.7) * 0.5 + 0.5) * (v.b[1] - v.a[1]) * 0.75;
    if (b.vis) b.lookAt(q.mv.x, q.mv.y + 1.2, q.mv.z, 6);
    else b.lookAt(v.b[0], v.a[1] + y, v.b[2], 3);
    yield;
  }
  return true;
}

// src/shared/sim/blueprint.ts
var P = (k, x, z, r = 0, y = 0) => ({ k, x, y, z, r });
var D6 = (k, x, z, r = 0, y = 0, over2) => ({ k, x, y, z, r, over: over2 });
var FOUND = [P("fsq", 0, -1.5), P("fsq", 0, 1.5), P("fsq", -3, -1.5), P("fsq", -3, 1.5), P("fsq", 3, -1.5), P("fsq", 3, 1.5)];
var WALLS = [P("door", 0, 3), P("win", -3, 3), P("win", 3, 3), P("wall", -4.5, 1.5, 3), P("wall", -4.5, -1.5, 3), P("wall", -3, -3, 2), P("wall", 0, -3, 2), P("wall", 3, -3, 2), P("wall", 4.5, -1.5, 1), P("win", 4.5, 1.5, 1)];
var CEIL = [P("floor", -3, -1.5, 0, 3), P("floor", -3, 1.5, 0, 3), P("floor", 0, -1.5, 0, 3), P("floor", 0, 1.5, 0, 3), P("floor", 3, -1.5, 0, 3), P("floor", 3, 1.5, 0, 3)];
var UPPER = [P("wall", 4.5, -1.5, 1, 3), P("win", 4.5, 1.5, 1, 3), P("wall", 3, -3, 2, 3), P("win", 0, -3, 2, 3), P("win", 3, 3, 0, 3), P("win", 0, 3, 0, 3), P("wall", -1.5, 1.5, 3, 3), P("wall", -1.5, -1.5, 3, 3), P("roof", 3, 1.5, 2, 6), P("roof", 0, 1.5, 2, 6), P("roof", 3, -1.5, 0, 6), P("roof", 0, -1.5, 0, 6), P("half", -4.5, 1.5, 3, 3), P("half", -4.5, -1.5, 3, 3), P("half", -3, 3, 0, 3), P("half", -3, -3, 2, 3)];
var DEPS = {
  door1: D6("door1", 0, 3),
  door2: D6("door2", 0, 3, 0, 0, "door1"),
  pl0: D6("planter", -3.5, -1.98),
  pl1: D6("planter", -1.7, -1.98),
  pl2: D6("planter", -3.5, 1.98),
  tank: D6("tank", -1.72, 2.28, 2),
  gen: D6("gen", 3.6, -2.5),
  lamp: D6("growlamp", -2.6, 0, 0, 2.8),
  spr: D6("sprinkler", -2.6, -0.9, 0, 2.8),
  dryer: D6("dryer", 0.15, -2.62),
  packer: D6("packer", 1.85, -2.5),
  cup: D6("cupboard", -4.12, 0, 1),
  gl0: D6("pane", 3, 3, 0, 3.9),
  gl1: D6("pane", 0, 3, 0, 3.9),
  gl2: D6("pane", 4.5, 1.5, 1, 3.9),
  gl3: D6("pane", 0, -3, 2, 3.9),
  box: D6("box2", 1.9, 2.45, 2),
  pc: D6("pc", 4.05, 2.25, 3),
  rig0: D6("rig", 4.12, -1.25, 3),
  rig1: D6("rig", 4.12, -0.1, 3),
  rig2: D6("rig", 4.12, 1.05, 3),
  router: D6("router", 4.4, 0.5, 3, 2.3),
  filter: D6("filter", -0.95, 0.1, 1, 2.8),
  bed: D6("bedroll", 1.95, -0.3, 1),
  light: D6("lampc", 1.6, 0.6, 0, 2.8),
  sh0: D6("shut", -3, 3, 0, 0.9),
  sh1: D6("shut", 4.5, 1.5, 1, 0.9),
  sh2: D6("saljlucka", 3, 3, 0, 0.9),
  neon: D6("neon", 0, 3.1, 0, 2.62),
  fan: D6("fan", 2.75, 0.95, 1),
  poster: D6("poster", 0.2, -2.9, 0, 2.12),
  bar0: D6("barricade", -2.6, 6.2),
  bar1: D6("barricade", 5.7, 5.3),
  wb: D6("wb1", 5.3, -1.4, 1),
  gen1: D6("gen", 1.4, -4.2, 2),
  gen2: D6("gen", 3.2, -4.2, 2),
  cam: D6("cam", -1.2, 3.1, 0, 2.6)
};
var ps = (l, n3) => l.map((p, i) => ({ id: n3 + i, t: "p", p }));
var ds = (...k) => k.map((key) => ({ id: key, t: "d", d: DEPS[key], key }));
var us = (l, g, n3) => l.map((p, i) => ({ id: `u${g}${n3}${i}`, t: "u", g, p }));
var STEPS = [
  ...ps(FOUND, "f"),
  ...ps(WALLS, "w"),
  ...ps(CEIL, "c"),
  ...ds("door1", "wb", "pl0", "tank", "gen", "lamp", "spr", "sh0", "sh1", "pl1", "dryer", "bed"),
  ...us(WALLS, 1, "w"),
  ...ds("pl2", "box", "packer", "cup", "sh2", "gen1", "router", "rig0", "pc"),
  ...us(FOUND, 1, "f"),
  ...us(CEIL, 1, "c"),
  ...ds("filter", "door2", "light"),
  ...us(WALLS, 2, "w"),
  ...ds("fan", "rig1", "gen2", "neon", "bar0", "bar1"),
  ...ps(UPPER, "o"),
  ...us(UPPER, 1, "o"),
  ...ds("gl0", "gl1", "gl2", "gl3", "rig2", "poster", "cam"),
  ...us(WALLS, 3, "w"),
  ...us(FOUND, 2, "f")
];
var CS = [1, 0, -1, 0];
var SN = [0, 1, 0, -1];
function toWorld(s, x, y, z, r) {
  const c = CS[s.q], n3 = SN[s.q];
  let yaw = (s.q + r) % 4 * (Math.PI / 2);
  if (yaw > Math.PI) yaw -= Math.PI * 2;
  return { x: s.x + x * c + z * n3, y: s.y + y, z: s.z - x * n3 + z * c, yaw };
}
function depSpot(w2, s, d) {
  const q = toWorld(s, d.x, d.y, d.z, d.r);
  if (!d.y && (Math.abs(d.x) > 4.6 || Math.abs(d.z) > 3.2)) q.y = w2.col.height(q.x, q.z);
  return q;
}
var pieceAt = (w2, s, p) => {
  const q = toWorld(s, p.x, p.y, p.z, p.r);
  for (const o2 of w2.pieces.values()) if (o2.k === p.k && Math.abs(o2.x - q.x) < 0.4 && Math.abs(o2.z - q.z) < 0.4 && Math.abs(o2.y - q.y) < 0.5) return o2;
  return null;
};
var depAt = (w2, s, d) => {
  const q = depSpot(w2, s, d);
  for (const o2 of w2.deps.values()) if (o2.k === d.k && Math.abs(o2.x - q.x) < 0.75 && Math.abs(o2.z - q.z) < 0.75 && Math.abs(o2.y - q.y) < 0.9) return o2;
  return null;
};
function stepDone(w2, s, t) {
  if (t.t === "p") return !!pieceAt(w2, s, t.p);
  if (t.t === "u") {
    const p = pieceAt(w2, s, t.p);
    return !p || p.g >= t.g;
  }
  if (depAt(w2, s, t.d)) return true;
  return t.key === "door1" && !!depAt(w2, s, DEPS.door2);
}
function nextSteps(w2, s, n3, skip) {
  const o2 = [];
  for (const t of STEPS) {
    if (skip(t) || stepDone(w2, s, t)) continue;
    o2.push(t);
    if (o2.length >= n3) break;
  }
  return o2;
}
var stepCost = (t) => t.t === "p" ? pieceCost(t.p.k, 0) : t.t === "u" ? pieceCost(t.p.k, t.g) : DEPLOY[t.d.k].cost;
function fitSite(w2, x, z, q) {
  const c = buildCtx(w2), s = q % 2 ? { x: Math.round(x), z: Math.floor(z) + 0.5, y: 0, q, own: 0 } : { x: Math.floor(x) + 0.5, z: Math.round(z), y: 0, q, own: 0 };
  let top = -1e9;
  for (const p of FOUND) {
    const o2 = toWorld(s, p.x, 0, p.z, 0), f = verifySpot("fsq", { ...c, pieces: w2.pieces.values(), deps: w2.deps.values() }, { ...o2, y: freeSpot("fsq", c, o2.x, o2.z, o2.yaw).y });
    if (!f.ok) return null;
    top = Math.max(top, f.y);
  }
  const d = toWorld(s, 0, 0, 5, 0);
  if (top - w2.col.height(d.x, d.z) > 0.5) return null;
  s.y = top;
  return s;
}
function pickSite(w2, avoid) {
  const h = w2.m.hideout, l = w2.m.clearings.map((c, i) => {
    let t = 0;
    for (const q of w2.m.trees) if (dist2(q.x, q.z, c.x, c.z) < 40) t++;
    return { c, i, s: dist2(c.x, c.z, h.x, h.z) - Math.min(30, t) * 2 + w2.rng.next() * 85 };
  }).filter((q) => !avoid(q.i) && ![...w2.pieces.values()].some((p) => p.team === CRIME && dist2(p.x, p.z, q.c.x, q.c.z) < 24)).sort((a, b) => a.s - b.s);
  for (const { c } of l) {
    let r = w2.m.nav[0], rd2 = 1e9;
    for (const n3 of w2.m.nav) {
      const d = dist2(n3.x, n3.z, c.x, c.z);
      if (d < rd2) {
        rd2 = d;
        r = n3;
      }
    }
    const a = Math.atan2(r.x - c.x, r.z - c.z), q = (Math.round(a / (Math.PI / 2)) % 4 + 4) % 4;
    for (const o2 of [q, (q + 1) % 4, (q + 3) % 4, (q + 2) % 4]) {
      const s = fitSite(w2, c.x, c.z, o2);
      if (s) return s;
    }
  }
  return null;
}
function findSite(w2) {
  const f = [...w2.pieces.values()].filter((p) => p.team === CRIME && p.k === "fsq");
  if (f.length < 4) return null;
  let b = null, bn = 3;
  for (const p of f) for (let q = 0; q < 4; q++) for (const o2 of FOUND) {
    const c = CS[q], n3 = SN[q], s = { x: p.x - (o2.x * c + o2.z * n3), z: p.z - (-o2.x * n3 + o2.z * c), y: p.y, q, own: 0 };
    let m = 0;
    for (const e of FOUND) if (pieceAt(w2, s, e)) m++;
    if (pieceAt(w2, s, WALLS[0])) m += 2;
    if (m > bn) {
      bn = m;
      b = s;
    }
  }
  return bn >= 6 ? b : null;
}

// src/shared/sim/botdron.ts
var LADDAD = 55;
var flygklar = (b) => b.a.inv.some((s) => s?.k === "drone" && (s.d ?? 100) >= LADDAD);
function startplats(b, x, z, r0, r12) {
  const { w: w2, a } = b, v0 = Math.atan2(a.mv.z - z, a.mv.x - x), P2 = [0, 0];
  let bs = 1e9, fann = false;
  for (let i = 0; i < 26; i++) {
    const v = v0 + (i % 2 ? 1 : -1) * (i >> 1) * 0.19, r = r0 + (r12 - r0) * (i * 0.618 % 1), X = x + Math.cos(v) * r, Z = z + Math.sin(v) * r, s = w2.grid.spot(X, Z, 3);
    if (!s || stord(w2, s[0], s[1])) continue;
    const y = w2.col.height(s[0], s[1]);
    if (y < 0.4 || w2.col.ceiling(s[0], s[1], 0.5, y + 1.1) < y + 9) continue;
    const p = Math.abs(i >> 1) * 5 + b.dist(s[0], s[1]) * 0.12;
    if (p < bs) {
      bs = p;
      P2[0] = s[0];
      P2[1] = s[1];
      fann = true;
    }
  }
  return fann ? P2 : null;
}
function* spanaFran(b, x, z, o2 = {}) {
  const { w: w2, a } = b, q = o2.bas, r = o2.r ?? 14, h = o2.h ?? 18;
  if (!flygklar(b)) return false;
  const s = startplats(b, x, z, 46, 78);
  if (!s) return false;
  if (!(yield* b.travel(s[0], s[1], 2.5, { stop: () => !!q && q.state !== "none" }))) return false;
  if (a.car) yield* b.alight();
  const t0 = w2.t + 4;
  while (!b.hold("drone")) {
    if (w2.t > t0) return false;
    b.lookAt(x, a.mv.y + 6, z, 5);
    yield;
  }
  yield* b.wait(0.7, () => b.lookAt(x, a.mv.y + 6, z, 5));
  const d = startaDron(w2, a);
  if (!d) return false;
  b.trace("dr\xF6naren upp");
  b.say(`Dr\xF6naren \xE4r uppe \xF6ver ${w2.place(x, z)}`, 60, "cop");
  let kom = false;
  try {
    const y = Math.max(w2.col.height(x, z), q ? q.y : -9) + h;
    d.varm = true;
    d.lamp = w2.night;
    d.mal = { x, y, z, r, h: h - 1.2, v: Math.atan2(d.z - z, d.x - x), t: 0 };
    let slut = w2.t + 60;
    while (a.dr === d.id && w2.t < slut) {
      if (!kom && dist2(d.x, d.z, x, z) < r + 9) {
        kom = true;
        slut = w2.t + (o2.tid ?? [26, 34, 42][b.skill]);
      }
      if (o2.klar?.(d)) break;
      if (q) {
        if (!w2.bases.includes(q) || q.state !== "none" || d.full) break;
        if (d.ev >= 0) {
          b.mind.known.add(q.id);
          d.mal.x += clamp(q.x - d.mal.x, -0.2, 0.2);
          d.mal.z += clamp(q.z - d.mal.z, -0.2, 0.2);
        }
      }
      yield;
    }
  } finally {
    if (a.dr === d.id) slappDron(w2, a);
  }
  const hem3 = w2.t + 24;
  while (w2.dron.has(d.id) && d.st < 3 && w2.t < hem3) {
    b.lookAt(d.x, d.y, d.z, 4);
    yield;
  }
  if (w2.dron.has(d.id) && d.st === 3 && b.dist(d.x, d.z) < 120) yield* b.use("dron", d.id, d.x, d.y, d.z, 2, { t: 40 });
  b.trace(`dr\xF6naren klar: ${kom ? "filmade" : "kom inte fram"}, ${w2.dron.has(d.id) ? "kvar ute" : b.n("drone") ? "hemma" : "borta"}`);
  return kom;
}
var TAL = [6.5, 4, 2.2];
var SKJUT = [30, 40, 50];
function dronMal(b) {
  const { w: w2, a } = b;
  if (!w2.dron.size || a.car || a.mv.tn || inCity2(a.mv.x, a.mv.z) && a.wanted < 2 && a.team !== COP) return null;
  let o2 = null, bd = SKJUT[b.skill];
  const e = w2.eye(a);
  for (const d of w2.dron.values()) {
    if (d.team === a.team || d.st > 1) continue;
    const l = Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z);
    if (l < bd && w2.col.los(e.x, e.y, e.z, d.x, d.y, d.z, F_SHOT)) {
      bd = l;
      o2 = d;
    }
  }
  const k = o2 ? "dron" + o2.id : "";
  if (!o2) return null;
  if (!(k in b.mem)) {
    b.mem[k] = w2.t;
    b.say(a.team === COP ? "Det h\xE4nger en dr\xF6nare \xF6ver oss!" : "En dr\xF6nare! Den ser oss.", 40, "bad", "dron");
  }
  return w2.t - b.mem[k] > TAL[b.skill] && b.gun(bd) && w2.t > (b.mem.dronVila ?? 0) ? o2 : null;
}
function* skjutNer(b, d) {
  const { w: w2, a } = b, s = b.skill, slut = w2.t + 11, t0 = w2.t;
  let nx = 0, ny = 0, skott = 0;
  while (w2.t < slut && w2.dron.has(d.id) && d.st <= 1 && a.st === OK) {
    const e = w2.eye(a), l = Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z), lag = [0, 0.05, 0.07][s];
    if (l > SKJUT[s] + 12) break;
    const k = b.gun(l), g = GUNS[k];
    if (!g) return false;
    const br = SKILL.noise[s] * 1.25 * (1 + 1.4 * Math.exp(-(w2.t - t0) / 1.4)), f = Math.exp(-TICK / 0.4), n3 = Math.sqrt(1 - f * f);
    nx = nx * f + br * n3 * w2.rng.gauss();
    ny = ny * f + br * 0.8 * n3 * w2.rng.gauss();
    const X = d.x + d.vx * lag, Y = d.y + d.vy * lag, Z = d.z + d.vz * lag, yw = yawTo(e.x, e.z, X, Z);
    b.look(yw + nx, Math.atan2(Y - e.y, Math.hypot(X - e.x, Z - e.z)) + ny, SKILL.turn[s]);
    if (!b.hold(k)) {
      yield;
      continue;
    }
    const it = a.inv[a.sel];
    if (!it || a.rel > 0) {
      yield;
      continue;
    }
    if ((it.d ?? 0) <= 0) {
      b.i.b |= B_RELOAD;
      yield;
      continue;
    }
    b.i.b |= B_AIM;
    if (w2.t - t0 > SKILL.react[s] + 0.4 && Math.abs(wrapAngle(yw - a.ay)) < 0.12 && w2.t > skott && !(a.b & B_FIRE) && w2.col.los(e.x, e.y, e.z, d.x, d.y, d.z, F_SHOT)) {
      b.i.b |= B_FIRE;
      skott = w2.t + 60 / g.rpm * b.rnd(1.4, 2.6 - s * 0.4) + (g.auto ? 0.12 : 0.25);
    }
    yield;
  }
  const ner2 = !w2.dron.has(d.id) || d.st >= 4;
  if (ner2) b.say("Dr\xF6naren \xE4r nere!", 10, "good");
  else b.mem.dronVila = w2.t + 14;
  return ner2;
}
function* sokUppifran(b, x, z) {
  const { w: w2 } = b;
  b.say(`Tappade bort en misst\xE4nkt vid ${w2.place(x, z)}. Jag letar fr\xE5n luften.`, 40, "cop");
  let sist = w2.t;
  return yield* spanaFran(b, x, z, { r: 15, h: 21, tid: 46, klar: (d) => {
    for (const f of d.fynd) {
      const p = f[1] === 2 ? w2.actors.get(f[0]) : null;
      if (!p || p.wanted < 1 || !d.mal) continue;
      sist = w2.t;
      d.mal.x += clamp(p.mv.x - d.mal.x, -0.3, 0.3);
      d.mal.z += clamp(p.mv.z - d.mal.z, -0.3, 0.3);
      break;
    }
    return w2.t - sist > 26;
  } });
}
var tappad = (b) => {
  for (const d of b.w.dron.values()) if (d.st === 3 && d.own === b.a.id && b.dist(d.x, d.z) < 220 && !b.shunned("dron" + d.id)) return d;
  return null;
};

// src/shared/sim/botlucka.ts
var HYLLA = 15;
var SNALT = 7;
var FULL_KASSA = 1500;
var taken = (b, k) => {
  const c = b.mind.claims.get(k);
  return !!c && c.by !== b.a.id && c.t > b.w.t && b.w.actors.has(c.by);
};
var saljluckor = (w2) => [...w2.deps.values()].filter((d) => d.k === "saljlucka" && d.team === CRIME);
var egna = (w2) => saljluckor(w2).filter((d) => w2.actors.get(d.own)?.bot !== false || !w2.players(CRIME).some((p) => !p.bot));
var lager = (d) => Object.keys(LUCKA_VAROR).reduce((n3, k) => n3 + count(d.s, k), 0);
var lugnt = (b, d) => !b.w.bases.some((q) => (q.state === "raid" || q.state === "wait") && dist2(q.x, q.z, d.x, d.z) < q.r + 12);
function* framme(b, d) {
  return (yield* b.use("open", d.id, d.x, d.y + 0.5, d.z, 2.2, { own: d.id, fx: -Math.sin(d.yaw), fz: -Math.cos(d.yaw), t: 20 })) && (yield* b.wait(0.4), true);
}
function snal(b) {
  if (b.n("pack") + b.n("moon") < 4) return null;
  return saljluckor(b.w).filter((d) => d.on && b.dist(d.x, d.z) < 45 && lager(d) < SNALT && lugnt(b, d) && !b.shunned("lk" + d.id) && !taken(b, "lk" + d.id)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0] ?? null;
}
function* fyllLuckan(b, d) {
  b.claim("lk" + d.id, 25);
  let n3 = 0;
  if (yield* framme(b, d)) {
    n3 = b.put("pack", HYLLA - lager(d));
    n3 += b.put("moon", Math.min(3, HYLLA - lager(d)));
    command(b.w, b.a, "close", []);
  }
  b.drop("lk" + d.id);
  if (!n3) {
    b.shun("lk" + d.id, 45);
    return false;
  }
  b.say("Jag fyllde p\xE5 luckan", 150, "crime");
  return true;
}
function kassan(b, minst = FULL_KASSA, R3 = 60) {
  return egna(b.w).find((d) => count(d.s, "dirty") >= minst && b.dist(d.x, d.z) < R3 && !b.shunned("ks" + d.id) && !taken(b, "ks" + d.id)) ?? null;
}
function* tomKassan(b, d) {
  b.claim("ks" + d.id, 25);
  const n3 = (yield* framme(b, d)) ? b.grab("dirty") : 0;
  command(b.w, b.a, "close", []);
  b.drop("ks" + d.id);
  if (!n3) b.shun("ks" + d.id, 45);
  return n3 > 0;
}
function* tomLuckan(b, d) {
  if (!(yield* framme(b, d))) return false;
  for (const k of ["dirty", ...Object.keys(LUCKA_VAROR)]) b.grab(k);
  command(b.w, b.a, "close", []);
  return true;
}
var kassor = (w2) => egna(w2).reduce((n3, d) => n3 + (d.s[KASSA]?.n ?? 0), 0);
function kundMedPase(b, R3 = 34) {
  const { w: w2 } = b;
  let o2 = null, bs = R3;
  for (const q of w2.actors.values()) {
    if (q.key !== "kund" || q.gone || q.st !== OK) continue;
    const g = q.ai;
    if (g.klar || !g.kop || b.shunned("kund" + q.id) || taken(b, "kund" + q.id)) continue;
    const l = b.dist(q.mv.x, q.mv.z);
    if (l < bs && b.sees(q)) {
      bs = l;
      o2 = q;
    }
  }
  return o2;
}
function* stoppaKund(b, q) {
  const { w: w2, a } = b, g = q.ai, e = w2.t + 18, k = "kund" + q.id;
  b.claim(k, 20);
  b.say(`Jag stoppar n\xE5gon som kommer fr\xE5n ett hus vid ${w2.place(q.mv.x, q.mv.z)}`, 60, "cop");
  try {
    while (w2.t < e && w2.actors.has(q.id) && q.st === OK && !g.klar) {
      yield* b.beat();
      if (a.car) {
        yield* b.alight();
        continue;
      }
      if (b.dist(q.mv.x, q.mv.z) > 2) {
        yield* b.walk(q.mv.x + q.mv.vx * 0.5, q.mv.z + q.mv.vz * 0.5, 1.3, { run: true, t: 1.2, stop: () => b.dist(q.mv.x, q.mv.z) < 1.8 });
        continue;
      }
      yield* b.act("visit", q.id, () => b.lookAt(q.mv.x, q.mv.y + 1.2, q.mv.z));
      if (!g.klar) yield* b.wait(0.2);
    }
    return g.klar;
  } finally {
    b.drop(k);
    b.shun(k, 200);
  }
}

// src/shared/sim/botcrime.ts
var own2 = (w2, k) => [...w2.deps.values()].filter((d) => d.team === CRIME && d.k === k);
var boxes = (w2) => [...w2.deps.values()].filter((d) => d.team === CRIME && (d.k === "box2" || d.k === "box1" || d.k === "safebox"));
function worth(s) {
  let v = 0;
  for (const q of s) if (q) v += q.k === "dirty" ? q.n : (EXPORT[q.k] ?? 0) * (ITEMS[q.k]?.v ?? 0) * q.n;
  return v;
}
var stashWorth = (w2) => boxes(w2).reduce((n3, d) => n3 + worth(d.s), 0) + kassor(w2);
function site(b, make = true) {
  const M = b.mind, w2 = b.w;
  if (M.site) {
    if (M.site.own && w2.t > M.siteT) {
      M.siteT = w2.t + 20;
      let n3 = 0;
      for (const p of w2.pieces.values()) if (p.team === CRIME && dist2(p.x, p.z, M.site.x, M.site.z) < 9) n3++;
      if (!n3) {
        M.site = null;
        return null;
      }
    }
    return M.site;
  }
  if (w2.t < M.siteT) return null;
  M.siteT = w2.t + 4;
  const f = findSite(w2);
  if (f) {
    f.own = 1;
    return M.site = f;
  }
  if (!make) return null;
  const s = pickSite(w2, (i) => (M.been.get(i) ?? -1e9) > w2.t - 900);
  if (s) {
    M.site = s;
    b.say(`Jag bygger v\xE5rt hus vid ${w2.place(s.x, s.z)}`, 300, "crime");
  }
  return s;
}
function humanBase(b) {
  const { w: w2 } = b;
  if (!w2.players(CRIME).some((p) => !p.bot)) return null;
  const S3 = b.mind.site;
  let x = 0, z = 0, n3 = 0;
  for (const p of w2.pieces.values()) if (p.team === CRIME && !(S3 && dist2(p.x, p.z, S3.x, S3.z) < 11)) {
    x += p.x;
    z += p.z;
    n3++;
  }
  return n3 >= 4 ? { x: x / n3, z: z / n3 } : null;
}
function home(b) {
  const S3 = b.mind.site;
  if (S3?.own) return S3;
  return humanBase(b) ?? S3;
}
var busyCops = (w2, x, z, r) => w2.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, x, z) < r);
var lay = (b, what) => b.say(what, 60);
function bench(b, l) {
  const { w: w2 } = b;
  let o2 = null, bd = 1e9;
  const add = (x, y, z, id) => {
    const d = b.dist(x, z);
    if (d < bd) {
      bd = d;
      o2 = { x, y, z, id };
    }
  };
  for (const d of w2.deps.values()) if (d.team === CRIME && DEPLOY[d.k].use === "bench" && +d.k[2] >= l) add(d.x, d.y, d.z, d.id);
  if (l <= 1) {
    const h = w2.m.hideout.bench;
    add(h.x, h.y, h.z, 0);
  }
  return o2;
}
function* craft(b, k, n3 = 1) {
  const { w: w2, a } = b, r = recipeFor(k), R3 = RECIPES[r];
  if (!R3 || !canPay(a.inv, R3.in, n3)) return false;
  if (R3.wb > w2.benchLevel(a)) {
    const p2 = bench(b, R3.wb);
    if (!p2) return false;
    const s = b.stand(p2.x, p2.y + 0.8, p2.z, 2.6, p2.id);
    if (b.dist(p2.x, p2.z) > 45 ? !(yield* b.travel(s?.[0] ?? p2.x, s?.[1] ?? p2.z, s ? 0.8 : 2.4)) : !(yield* b.walk(s?.[0] ?? p2.x, s?.[1] ?? p2.z, s ? 0.6 : 2.4))) return false;
  }
  const had = b.n(k);
  command(w2, a, "craft", [r, n3]);
  if (!a.craft.length) return false;
  const p = R3.wb ? bench(b, R3.wb) : null;
  const end = w2.t + R3.t * n3 + 5;
  while (a.craft.length && w2.t < end) {
    if (p && b.dist(p.x, p.z) < 4) b.lookAt(p.x, p.y + 0.9, p.z, 5);
    yield;
  }
  return b.n(k) > had;
}
function node(b, k) {
  const { w: w2 } = b, H4 = home(b);
  let o2 = null, bs = 1e9;
  const add = (id, x, y, z, r, ow, key) => {
    const d = b.dist(x, z), s = d + (H4 ? dist2(x, z, H4.x, H4.z) * 0.35 : 0) + (inCity2(x, z) ? 70 : 0);
    if (s >= bs || b.shunned(key)) return;
    const c = b.mind.claims.get(key);
    if (c && c.by !== b.a.id && c.t > w2.t) return;
    bs = s;
    o2 = { id, x, y, z, r, own: ow, key, d };
  };
  if (k === "wood") {
    for (const t of w2.m.trees) if (t.k !== 3 && (w2.trees.get(t.id)?.left ?? 1) > 0) add(t.id, t.x, t.y, t.z, 0.25 * t.s, OWN_TREE + t.id, "t" + t.id);
  } else {
    for (const r of w2.m.rocks) if (r.k === k && (w2.rocks.get(r.id)?.left ?? 1) > 0) add(r.id, r.x, r.y, r.z, 0.95 * r.s, OWN_ROCK + r.id, "r" + r.id);
    if (k === "metal") {
      for (const s of w2.m.scraps) if ((w2.scraps.get(s.id)?.left ?? 1) > 0) add(s.id, s.x, s.y, s.z, 0.4, 0, "k" + s.id);
    }
  }
  return o2;
}
var leftOf = (w2, n3) => (n3.key[0] === "t" ? w2.trees : n3.key[0] === "r" ? w2.rocks : w2.scraps).get(n3.id)?.left ?? 1;
function* harvest(b, k, want) {
  const { w: w2, a } = b, T2 = k === "wood" ? "axe" : "pick";
  if (!b.n(T2) && b.n("wood") >= 60 && b.n("metal") >= 50) yield* craft(b, T2);
  let miss = 0;
  while (b.n(k) < want && (b.room() > 0 || b.n(k) % 1e3 > 0)) {
    const tool2 = b.n(T2) ? T2 : b.n("axe") ? "axe" : b.n("pick") ? "pick" : "rock";
    const n3 = node(b, k);
    if (!n3 || n3.d > 300) return false;
    b.claim(n3.key, 60);
    const s = b.stand(n3.x, n3.y + 0.8, n3.z, n3.r + 1.75, n3.own);
    if (!(yield* b.walk(s?.[0] ?? n3.x, s?.[1] ?? n3.z, s ? 0.45 : n3.r + 1.2))) {
      b.shun(n3.key, 200);
      if (++miss > 4) return false;
      continue;
    }
    let got = b.n(k), gt = w2.t;
    while (leftOf(w2, n3) > 0 && b.n(k) < want + 60) {
      b.lookAt(n3.x, k === "wood" ? n3.y + 1.25 : n3.own ? n3.y + 0.5 : n3.y + 0.2, n3.z, 8);
      if (b.dist(n3.x, n3.z) > n3.r + 1.9) b.go(n3.x - a.mv.x, n3.z - a.mv.z);
      if (b.hold(tool2) && b.off(n3.x, n3.z) < 0.25) b.i.b |= B_FIRE;
      yield;
      if (b.n(k) !== got) {
        got = b.n(k);
        gt = w2.t;
      } else if (w2.t - gt > 4) {
        b.shun(n3.key, 240);
        miss++;
        break;
      }
    }
    b.drop(n3.key);
    if (miss > 4) return false;
  }
  return b.n(k) >= want;
}
var USEFUL = { tech: 9, gpu: 9, cloth: 7, dirty: 9, pistol: 8, smg: 9, revolver: 7, shotgun: 7, a9: 6, a12: 4, a357: 3, vest1: 7, vest2: 9, medkit: 8, bandage: 6, seed: 5, fuel: 6, metal: 6, pickset: 7, usb: 5, powder: 4, bag: 6, soil: 5, wood: 3, jewel: 9, gold: 9, stolen: 8, pack: 8, weed: 6, a556: 3, drill: 8, charge: 5, axe: 3, pick: 3, hammer: 3, plan: 3, moon: 7, evid: 9, radio: 5, rifle: 9, smoke: 2 };
function* rummage(b, c) {
  const { w: w2, a } = b;
  if (!(yield* b.use("open", c.id, c.x, c.y + 0.45, c.z, 2.1, { t: 10 + b.dist(c.x, c.z) * 0.5 }))) return false;
  yield* b.wait(0.4);
  const l = c.s.map((q, i) => ({ q, i })).filter((o2) => o2.q && USEFUL[o2.q.k]).sort((p, q) => USEFUL[q.q.k] - USEFUL[p.q.k]);
  for (const { q, i } of l) {
    if (a.open !== c.id) break;
    if (!q || c.s[i] !== q) continue;
    if (["axe", "pick", "hammer", "plan", "bag", "drill"].includes(q.k) && b.n(q.k)) continue;
    command(w2, a, "quick", [1, i]);
    yield* b.wait(0.22);
  }
  command(w2, a, "close", []);
  b.dress();
  return true;
}
function lootSpot(b, kinds) {
  const { w: w2 } = b;
  let o2 = null, bs = 1e9;
  for (const c of w2.conts.values()) {
    if (c.k !== "loot" || c.nb || !kinds.includes(c.lk ?? "crate") || b.shunned("l" + c.id)) continue;
    const q = w2.grid.idx(c.x, c.z);
    if (q < 0 || (w2.grid.cell(q), c.y > w2.grid.h[q] + 1.4)) continue;
    const d = b.dist(c.x, c.z);
    if (d < 45 && !nItems(c.s) || (b.mind.claims.get("l" + c.id)?.t ?? 0) > w2.t) continue;
    const s = d + (c.lk === "tech" || c.lk === "weapon" ? -25 : 0);
    if (s < bs && d < 190) {
      bs = s;
      o2 = c;
    }
  }
  return o2;
}
function* scavenge(b, kinds = ["trash", "crate", "tool", "tech", "weapon"], n3 = 3) {
  let any = false;
  for (let i = 0; i < n3; i++) {
    const c = lootSpot(b, kinds);
    if (!c) break;
    b.claim("l" + c.id, 60);
    if (b.dist(c.x, c.z) > 110) yield* b.travel(c.x, c.z, 3);
    if (yield* rummage(b, c)) any = true;
    b.shun("l" + c.id, 260);
    if (b.room() < 3) break;
  }
  return any;
}
function seller(w2, shop) {
  if (shop === "skrot") {
    for (const a of w2.actors.values()) if (a.kind === "dealer") return a.mv;
    return null;
  }
  const v = w2.m.villages.find((q) => q.key === shop);
  return v ? { x: v.buyer.x, y: v.y, z: v.buyer.z } : null;
}
function* visit(b, shop) {
  const p = seller(b.w, shop);
  if (!p) return false;
  const s = b.w.grid.spot(p.x, p.z, 4);
  return (yield* b.travel(s?.[0] ?? p.x, s?.[1] ?? p.z, 2.7)) || b.dist(p.x, p.z) < 5;
}
function* shopRun(b, shop, list2, keep = 0) {
  const { w: w2, a } = b;
  if (!(yield* visit(b, shop))) {
    b.shun("shop" + shop, 90);
    return false;
  }
  const p = seller(w2, shop);
  let any = false;
  for (const [k, n3] of list2) {
    const i = SHOPS[shop].sells.findIndex((s) => s[0] === k);
    if (i < 0) continue;
    for (let q = 0; q < n3; q++) {
      if (b.n("dirty") - keep < SHOPS[shop].sells[i][2] || b.room() < 1) break;
      command(w2, a, "buy", [shop, i, 1]);
      any = true;
      yield* b.wait(0.3, () => b.lookAt(p.x, p.y + 1.4, p.z));
    }
  }
  b.dress();
  return any;
}
function pieceStand(b, k, q) {
  const { w: w2, a } = b, G2 = w2.grid, sh = pieceShapes({ id: 0, k: k.p.k, x: q.x, y: q.y, z: q.z, yaw: q.yaw, g: 0, hp: 1, st: 1, b: 0 });
  const ok = (x, z, y) => {
    const d = dist2(x, z, q.x, q.z);
    return d < 6.8 && d > (q.y > y + 2 ? 0 : 1) && !sh.some((s) => s.y1 > y + 0.3 && s.y0 < y + 1.9 && w2.col.overlapXZ(s, x, z, 0.5));
  };
  if (ok(a.mv.x, a.mv.z, a.mv.y)) return true;
  let o2 = null, bs = 1e9;
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const x = Math.floor(q.x) + i + 0.5, z = Math.floor(q.z) + j + 0.5, c = G2.idx(x, z);
    if (c < 0 || G2.cell(c) !== 1 || !ok(x, z, G2.h[c])) continue;
    const s = b.dist(x, z) + Math.abs(dist2(x, z, q.x, q.z) - 4) * 0.5;
    if (s < bs) {
      bs = s;
      o2 = [x, z];
    }
  }
  return o2;
}
function* buildStep(b, S3, t) {
  const { w: w2, a } = b;
  if (t.t === "p") {
    const q = toWorld(S3, t.p.x, t.p.y, t.p.z, t.p.r);
    if (!b.n("plan") && !(yield* craft(b, "plan"))) return false;
    for (let n3 = 0; n3 < 3; n3++) {
      const s = pieceStand(b, t, q);
      if (!s) return false;
      if (s !== true && !(yield* b.walk(s[0], s[1], 0.5))) return false;
      const e = w2.t + 1.6;
      while (w2.t < e) {
        b.lookAt(q.x, q.y + 1.2, q.z, 6);
        if (b.hold("plan") && b.off(q.x, q.z) < 0.35) break;
        yield;
      }
      yield* b.wait(b.rnd(0.12, 0.4));
      command(w2, a, "place", [t.p.k, q.x, q.y, q.z, q.yaw]);
      yield;
      if (pieceAt(w2, S3, t.p)) {
        S3.own = 1;
        return true;
      }
      b.go(b.rnd(-1, 1), b.rnd(-1, 1));
      yield* b.wait(0.7);
    }
    return false;
  }
  if (t.t === "u") {
    const p = pieceAt(w2, S3, t.p);
    if (!p) return true;
    if (!b.n("hammer") && !(yield* craft(b, "hammer"))) return false;
    if (Math.hypot(b.dist(p.x, p.z), p.y + 1 - a.mv.y - 1.6) > 6.4) {
      const s = pieceStand(b, { id: "", t: "p", p: t.p }, p);
      if (!s) return false;
      if (s !== true && !(yield* b.walk(s[0], s[1], 0.5))) return false;
    }
    const e = w2.t + 1.5;
    while (w2.t < e) {
      b.lookAt(p.x, p.y + 1.2, p.z, 6);
      if (b.hold("hammer") && b.off(p.x, p.z) < 0.4) break;
      yield;
    }
    yield* b.wait(b.rnd(0.1, 0.3));
    command(w2, a, "up", [p.id, t.g]);
    yield;
    return p.g >= t.g;
  }
  const k = t.d.k;
  if (!b.n(k) && !(yield* craft(b, k))) return false;
  if (t.d.over) {
    const o2 = [...w2.deps.values()].find((d) => d.k === t.d.over && dist2(d.x, d.z, depSpot(w2, S3, t.d).x, depSpot(w2, S3, t.d).z) < 0.8);
    if (o2) {
      if (!(yield* near3(b, o2.x, o2.z, 4)) || !(yield* ready(b, "hammer", o2.x, o2.y + 1, o2.z))) return false;
      command(w2, a, "raze", [o2.id]);
      yield;
    }
  }
  return yield* putDown(b, k, depSpot(w2, S3, t.d));
}
function* near3(b, x, z, r) {
  if (b.dist(x, z) < r) return true;
  const s = b.stand(x, b.w.grid.h[b.w.grid.idx(x, z)] + 1, z, r);
  return yield* b.walk(s?.[0] ?? x, s?.[1] ?? z, s ? 0.6 : r);
}
function* ready(b, k, x, y, z) {
  const e = b.w.t + 2;
  while (b.w.t < e) {
    b.lookAt(x, y, z, 7);
    if (b.hold(k) && b.off(x, z) < 0.3) return true;
    yield;
  }
  return false;
}
function* putDown(b, k, q) {
  const { w: w2, a } = b, G2 = w2.grid, f = DEPLOY[k], ty = f.at === "door" || f.at === "garage" ? q.y + 1.1 : f.at === "win" ? q.y + 0.55 : q.y;
  const c = buildCtx(w2);
  const fits2 = (x, z, y) => {
    const ey = y + 1.62, l2 = Math.hypot(q.x - x, ty - ey, q.z - z);
    if (l2 > 5.6 || l2 < 0.9 || f.solid && dist2(x, z, q.x, q.z) < Math.max(f.w, f.dp) * 0.5 + 0.42) return false;
    const s = findDepSpot(k, c, x, ey, z, (q.x - x) / l2, (ty - ey) / l2, (q.z - z) / l2, 0, 6.6, q.yaw);
    return !!s && s.ok && Math.hypot(s.x - q.x, s.z - q.z) < 0.45 && Math.abs(s.y - q.y) < 0.6;
  };
  const l = [];
  for (let j = -5; j <= 5; j++) for (let i2 = -5; i2 <= 5; i2++) {
    const x = Math.floor(q.x) + i2 + 0.5, z = Math.floor(q.z) + j + 0.5, n3 = G2.idx(x, z);
    if (n3 < 0 || G2.cell(n3) !== 1) continue;
    l.push([x, z, b.dist(x, z) + Math.abs(dist2(x, z, q.x, q.z) - 2) * 0.6]);
  }
  l.sort((p, r) => p[2] - r[2]);
  let tries = 0;
  if (!fits2(a.mv.x, a.mv.z, a.mv.y)) {
    let ok = false;
    for (const [x, z] of l) {
      if (!fits2(x, z, G2.h[G2.idx(x, z)])) continue;
      if (yield* b.walk(x, z, 0.35)) {
        ok = true;
        break;
      }
      if (++tries > 2) break;
    }
    if (!ok) return false;
  }
  if (!(yield* ready(b, k, q.x, ty, q.z))) return false;
  yield* b.wait(0.25, () => b.lookAt(q.x, ty, q.z));
  const had = b.n(k);
  const i = a.inv.findIndex((s) => s?.k === k);
  command(w2, a, "dep", [i, q.x, q.y, q.z, q.yaw]);
  yield;
  return b.n(k) < had;
}
function can(b, t) {
  if (t.t === "d") {
    if (b.n(t.d.k)) return true;
    const R3 = RECIPES[recipeFor(t.d.k)];
    return canPay(b.a.inv, R3.in) && (R3.wb === 0 || !!bench(b, R3.wb));
  }
  return canPay(b.a.inv, stepCost(t)) && (t.t === "p" ? b.n("plan") > 0 || b.n("wood") > 60 : b.n("hammer") > 0 || b.n("wood") > 120);
}
function* construct(b) {
  const { w: w2 } = b;
  for (let n3 = 0; n3 < 40; n3++) {
    const S3 = site(b);
    if (!S3) return false;
    const l = nextSteps(w2, S3, 9, (t2) => b.shunned("s" + t2.id) || taken2(b, "s" + t2.id));
    if (!l.length) return false;
    const t = l.find((q) => can(b, q));
    if (!t) return n3 > 0;
    if (b.dist(S3.x, S3.z) > 60) {
      if (!(yield* b.travel(S3.x + 1.5, S3.z + 7, 6))) return false;
    }
    if (!stepDone(w2, S3, t)) {
      b.claim("s" + t.id, 45);
      const ok = yield* buildStep(b, S3, t);
      b.drop("s" + t.id);
      if (!ok) {
        b.trace("misslyckades: " + t.id);
        b.shun("s" + t.id, 50);
      }
    }
    yield;
  }
  return true;
}
var LUCKA = { k: "tunnel", x: 0.1, y: 0, z: -0.9, r: 0 };
var luckor = (b, S3) => [...b.w.deps.values()].filter((d) => d.k === "tunnel" && d.team === CRIME && dist2(d.x, d.z, S3.x, S3.z) < 60);
function utplats(b, i) {
  const { w: w2 } = b, c = buildCtx(w2);
  let o2 = null, bs = -1e9;
  for (let n3 = 0; n3 < 40; n3++) {
    const v = b.rnd(0, 6.28), r = b.rnd(15, 27), x = i.x + Math.cos(v) * r, z = i.z + Math.sin(v) * r, k = w2.grid.idx(x, z);
    if (k < 0 || w2.grid.cell(k) !== 1) continue;
    const q = findDepSpot("tunnel", c, x, w2.col.height(x, z) + 1.5, z, 0, -1, 0, v, 4);
    if (!q?.ok) continue;
    let t = 0;
    for (const e of w2.m.trees) if (dist2(e.x, e.z, x, z) < 6) t++;
    const s = Math.min(30, onRoad(w2.m, x, z).d) + Math.min(4, t) * 4 - r * 0.5;
    if (s > bs) {
      bs = s;
      o2 = { x: q.x, y: q.y, z: q.z, yaw: q.yaw };
    }
  }
  return o2;
}
function tunnelbehov(b, S3) {
  const { w: w2 } = b;
  if (b.skill < 1 || w2.t < 300 || b.shunned("tunnla") || taken2(b, "tunnel") || !depAt(w2, S3, DEPS.cup)) return null;
  const l = luckor(b, S3);
  if (l.some((d) => gangAv(w2, d)?.klar)) return null;
  const n3 = Math.max(0, 2 - l.length - b.n("tunnel")), C4 = DEPLOY.tunnel.cost, P2 = b.n("pick") ? {} : RECIPES[recipeFor("pick")].in, o2 = {};
  for (const k of ["wood", "metal"]) o2[k] = Math.max(0, (C4[k] ?? 0) * n3 + (P2[k] ?? 0) - b.n(k));
  return o2;
}
function* tunnla(b, S3) {
  const { w: w2 } = b;
  b.claim("tunnel", 260);
  try {
    if (!b.n("pick")) yield* craft(b, "pick");
    for (let n3 = 0; n3 < 2; n3++) {
      const l = luckor(b, S3);
      if (l.length >= 2) break;
      if (!b.n("tunnel") && !(yield* craft(b, "tunnel"))) break;
      const q = l.length ? utplats(b, l[0]) : depSpot(w2, S3, LUCKA);
      if (!q) break;
      if (l.length && b.dist(q.x, q.z) > 9) yield* b.walk(q.x, q.z, 4, { run: false });
      if (!(yield* putDown(b, "tunnel", q))) break;
    }
    const g = ofardig(b, 90);
    if (!g) {
      b.shun("tunnla", 150);
      return false;
    }
    b.say("Jag gr\xE4ver en flykttunnel fr\xE5n huset ut i skogen.", 200, "crime");
    if (yield* grava(b, g)) return true;
    b.shun("tunnla", 60);
    return false;
  } finally {
    b.drop("tunnel");
  }
}
var taken2 = (b, k) => {
  const c = b.mind.claims.get(k);
  return !!c && c.by !== b.a.id && c.t > b.w.t && b.w.actors.has(c.by);
};
function lack(b, n3 = 6) {
  const S3 = site(b);
  if (!S3) return {};
  const need = {};
  for (const t of nextSteps(b.w, S3, n3, (q) => b.shunned("s" + q.id) || taken2(b, "s" + q.id))) {
    if (t.t === "d" && b.n(t.d.k)) continue;
    for (const [k, v] of Object.entries(stepCost(t))) need[k] = (need[k] ?? 0) + v;
  }
  const o2 = {};
  for (const [k, v] of Object.entries(need)) {
    const q = v - b.n(k);
    if (q > 0) o2[k] = q;
  }
  return o2;
}
var fuelLow = (b) => {
  const g = own2(b.w, "gen");
  if (!g.length || b.n("fuel") >= 5) return false;
  let dem = 0;
  for (const n3 of b.w.nets.values()) dem = Math.max(dem, n3.dem);
  return g.filter((d) => count(d.s, "fuel") >= 10).length < clamp(Math.ceil(dem / 16), 1, g.length);
};
var stashCash = (b) => boxes(b.w).reduce((n3, d) => n3 + (b.dist(d.x, d.z) < 90 ? count(d.s, "dirty") : 0), 0);
function* fetchCash(b, need) {
  for (const d of boxes(b.w)) {
    if (b.n("dirty") >= need) break;
    if (!count(d.s, "dirty") || b.dist(d.x, d.z) > 90) continue;
    if (yield* b.open(d)) {
      yield* b.wait(0.35);
      b.grab("dirty", need - b.n("dirty"));
      command(b.w, b.a, "close", []);
    }
  }
  return b.n("dirty") >= need;
}
function skrotList(b, need) {
  const l = [];
  let c = b.n("dirty");
  const add = (k, n3, p) => {
    n3 = Math.min(n3, Math.floor(c / p));
    if (n3 > 0) {
      l.push([k, n3]);
      c -= n3 * p;
    }
  };
  if (b.n("fuel") < 25 && (fuelLow(b) || b.w.t < 240 && !own2(b.w, "gen").length)) add("fuel", b.w.t < 240 ? 1 : 2, 320);
  if (need.tech) add("tech", Math.min(4, Math.ceil(need.tech / 8)), 520);
  if (need.metal && need.metal > 50) add("metal", Math.min(2, Math.ceil(need.metal / 200)), 520);
  if (c > 2200) add("fuel", 1, 320);
  return l;
}
function* procure(b, need) {
  const cash = b.n("dirty");
  if (((need.tech ?? 0) > 0 || (need.metal ?? 0) > 120) && cash > 900 && !b.shunned("shopskrot") && !taken2(b, "skrothandel")) {
    b.claim("skrothandel", 70);
    const ok = yield* shopRun(b, "skrot", skrotList(b, need));
    b.drop("skrothandel");
    if (ok) return true;
  }
  let any = false;
  for (const k of ["wood", "stone", "metal"]) {
    const n3 = need[k];
    if (!n3) continue;
    const cap = k === "metal" ? 700 : 950;
    if (yield* harvest(b, k, b.n(k) + clamp(n3 + 60, k === "metal" ? 120 : 240, cap))) any = true;
  }
  if (any) return true;
  if (need.cloth && cash > 900 && !b.shunned("shopbjorkby") && b.w.rng.chance(0.3)) return yield* shopRun(b, "bjorkby", [["cloth", 2]]);
  return yield* scavenge(b, need.tech ? ["tech", "tool", "crate", "trash"] : ["trash", "crate"], 3);
}
var wet = (w2, d) => own2(w2, "sprinkler").some((s) => s.p > 0 && dist2(s.x, s.z, d.x, d.z) < 4.2 && own2(w2, "tank").some((t) => t.wtr > 6 && dist2(t.x, t.z, s.x, s.z) < 9));
var siege = (w2, x, z) => w2.bases.some((q) => (q.state === "raid" || q.state === "wait") && dist2(q.x, q.z, x, z) < q.r + 12);
var powerLeft = (w2) => {
  let m = 0;
  for (const n3 of w2.nets.values()) m = Math.max(m, n3.sup + own2(w2, "gen").filter((g) => g.net === n3.id && !g.p && count(g.s, "fuel") > 3).length * 16 - n3.dem);
  return m;
};
function chore(b) {
  const { w: w2, a } = b;
  let o2 = null;
  const add = (n3, pr, d, g) => {
    const key = n3 + d.id;
    if (b.shunned(key) || taken2(b, key)) return;
    const p = pr - Math.min(8, b.dist(d.x, d.z) * 0.02);
    if (!o2 || p > o2.pr) o2 = { n: n3, pr: p, x: d.x, z: d.z, g: function* () {
      b.claim(key, 40);
      const ok = yield* g();
      b.drop(key);
      if (!ok) b.shun(key, 45);
      return ok;
    } };
  };
  for (const d of w2.deps.values()) {
    if (d.team !== CRIME || siege(w2, d.x, d.z)) continue;
    const f = DEPLOY[d.k];
    if (d.pl) {
      const ripe = d.pl.some((p) => p && p.gr >= 1), dry = d.pl.some((p) => p && p.w < 0.3), hole = d.pl.some((p) => !p);
      if (ripe) add("sk\xF6rdar", 58, d, () => reap(b, d));
      else if (dry && !wet(w2, d) && b.n("can")) add("vattnar", 57, d, () => pour(b, d));
      if (hole && b.n("seed") && (wet(w2, d) || b.n("can") && w2.sun() > 0.3)) add("s\xE5r", 54, d, () => sow(b, d));
    } else if (d.k === "gen") {
      const n3 = count(d.s, "fuel");
      if (n3 < 12 && b.n("fuel") >= 3) add("tankar", n3 < 3 ? 60 : 50, d, () => fill(b, d, "fuel", 60));
    } else if (d.k === "dryer") {
      if (b.n("bud")) add("torkar", 55, d, () => fill(b, d, "bud", 1e9));
      else if (count(d.s, "weed") >= 12 && !count(d.s, "bud")) add("h\xE4mtar", 53, d, () => empty(b, d, ["weed"]));
    } else if (d.k === "packer") {
      if (b.n("weed") && d.p >= 0 && own2(w2, "gen").some((g) => g.p > 0 || count(g.s, "fuel") > 0)) add("packar", 55, d, () => fill(b, d, "weed", 1e9));
      else if (count(d.s, "pack") >= 10 && !count(d.s, "weed")) add("h\xE4mtar", 53, d, () => empty(b, d, ["pack"]));
    } else if (d.k === "rig" && b.n("gpu") && count(d.s, "gpu") < 4 && powerLeft(w2) > 3) add("monterar", 52, d, () => fill(b, d, "gpu", Math.min(4 - count(d.s, "gpu"), Math.floor(powerLeft(w2) / 3))));
    else if (d.k === "pc" && d.p > 0.4 && w2.coins * w2.rate > 2600) add("s\xE4ljer krypto", 49, d, function* () {
      if (!(yield* b.use("pc", d.id, d.x, d.y + 0.75, d.z, 2.1, { own: d.id, fx: Math.sin(d.yaw), fz: Math.cos(d.yaw) }))) return false;
      yield* b.wait(1.2);
      command(w2, a, "coin", ["net", w2.coins]);
      return true;
    });
    else if ((d.k === "box2" || d.k === "box1" || d.k === "safebox") && nItems(d.s) < d.s.length - 2 && (b.n("dirty") > 5500 || b.n("jewel") + b.n("gold") + b.n("stolen") > 0) && b.dist(d.x, d.z) < 60) add("g\xF6mmer", 47, d, () => hide(b, d));
    else if (d.k === "saljlucka") {
      if (snal(b) === d) add("fyller luckan", 55, d, () => fyllLuckan(b, d));
      else if (kassan(b) === d) add("t\xF6mmer kassan", 51, d, () => tomKassan(b, d));
    }
    void f;
  }
  return o2;
}
function* reap(b, d) {
  let any = false;
  for (let i = 0; i < 4; i++) {
    const p = d.pl[i];
    if (!p || p.gr < 1) continue;
    const [x, z] = plantPos(d, i);
    if (yield* b.use("harvest", d.id * 4 + i, x, d.y + 0.9, z, 2.3, { own: d.id })) any = true;
  }
  if (any && b.n("seed")) yield* sow(b, d);
  return any;
}
function* sow(b, d) {
  let any = false;
  for (let i = 0; i < 4; i++) {
    if (d.pl[i] || !b.n("seed")) continue;
    const best = b.a.inv.map((s, j) => ({ s, j })).filter((q) => q.s?.k === "seed").sort((p, q) => gene(q.s.m) - gene(p.s.m))[0];
    if (best && best.j !== b.a.sel) {
      const o2 = b.a.inv.findIndex((s) => s?.k === "seed");
      if (o2 >= 0 && o2 !== best.j) {
        const t = b.a.inv[o2];
        b.a.inv[o2] = b.a.inv[best.j];
        b.a.inv[best.j] = t;
      }
    }
    const [x, z] = plantPos(d, i);
    if (yield* b.use("sow", d.id * 4 + i, x, d.y + 0.6, z, 2.3, { own: d.id })) any = true;
  }
  return any;
}
var gene = (m = "") => [...m].reduce((n3, c) => n3 + (c === "S" ? 3 : c === "G" ? 2.4 : c === "H" ? 1 : c === "D" ? 1.2 : -1.5), 0);
function* pour(b, d) {
  const { w: w2, a } = b;
  const T2 = own2(w2, "tank").filter((t) => t.wtr > 20 && dist2(t.x, t.z, d.x, d.z) < 14)[0];
  for (let n3 = 0; n3 < 3; n3++) {
    const c = a.inv.find((s) => s?.k === "can");
    if (!c) return false;
    if ((c.d ?? 0) < 20) {
      if (!T2 || !(yield* near3(b, T2.x, T2.z, 2))) return false;
      const e2 = w2.t + 6;
      while (w2.t < e2 && (c.d ?? 0) < 95) {
        b.lookAt(T2.x, T2.y + 0.8, T2.z);
        if (b.hold("can") && b.off(T2.x, T2.z) < 0.4) b.i.b |= B_FIRE;
        yield;
      }
    }
    if (!(yield* near3(b, d.x, d.z, 1.9))) return false;
    const e = w2.t + 7;
    while (w2.t < e && (c.d ?? 0) > 0 && d.pl.some((p) => p && p.w < 0.92)) {
      b.lookAt(d.x, d.y + 0.5, d.z);
      if (b.hold("can") && b.off(d.x, d.z) < 0.4) b.i.b |= B_FIRE;
      yield;
    }
    if (!d.pl.some((p) => p && p.w < 0.7)) return true;
  }
  return false;
}
function* fill(b, d, k, n3) {
  if (!(yield* b.open(d))) return false;
  yield* b.wait(0.35);
  const m = b.put(k, n3);
  command(b.w, b.a, "close", []);
  return m > 0;
}
function* empty(b, d, ks) {
  if (!(yield* b.open(d))) return false;
  yield* b.wait(0.35);
  let m = 0;
  for (const k of ks) m += b.grab(k);
  command(b.w, b.a, "close", []);
  return m > 0;
}
function* hide(b, d) {
  if (!(yield* b.open(d))) return false;
  yield* b.wait(0.4);
  const x = b.n("dirty") - 3e3;
  if (x > 0) b.put("dirty", x);
  for (const k of ["jewel", "gold", "stolen", "moon"]) b.put(k);
  command(b.w, b.a, "close", []);
  return true;
}
function sellSpot(b) {
  const { w: w2 } = b;
  let o2 = null;
  w2.m.villages.forEach((v, i) => {
    if (b.shunned("v" + i)) return;
    let s = 0;
    for (const k of ["pack", "weed", "moon"]) {
      let n3 = b.n(k), p = unitPrice(w2, i, k);
      if (!p) continue;
      const dem = w2.villages[i].dem[k] ?? 1, dr = (ITEMS[k].v ?? 0) / 26e3;
      for (let q = 0; n3 > 0; q++, n3--) s += p * Math.max(0.35, dem - q * dr) / dem;
    }
    const r = w2.villages[i].order;
    if (r && b.n(r.k) >= r.n) s *= 1.3;
    s -= b.dist(v.x, v.z) * 5;
    if (busyCops(w2, v.x, v.z, 45)) s *= 0.4;
    if (!o2 || s > o2.v) o2 = { i, v: s };
  });
  return o2;
}
function* sell(b) {
  const { w: w2, a } = b, t = sellSpot(b);
  if (!t) return false;
  const v = w2.m.villages[t.i];
  lay(b, `\xC5ker till ${v.name} och s\xE4ljer`);
  if (!(yield* visit(b, v.key))) {
    b.shun("v" + t.i, 120);
    return false;
  }
  let any = false;
  for (const k of ["pack", "moon", "weed"]) {
    const n3 = b.n(k);
    if (!n3 || !unitPrice(w2, t.i, k)) continue;
    const cap = Math.max(10, Math.floor(((w2.villages[t.i].dem[k] ?? 1) - 0.45) / ((ITEMS[k].v ?? 100) / 26e3)));
    yield* b.wait(0.8, () => b.lookAt(v.buyer.x, v.y + 1.5, v.buyer.z));
    command(w2, a, "sell", [k, Math.min(n3, cap)]);
    any = true;
  }
  return any;
}
function pickExt(b) {
  const { w: w2 } = b;
  let o2 = -1, bs = 1e9;
  w2.m.extracts.forEach((q, i) => {
    const e = w2.ext[i];
    if (b.shunned("x" + i) || e.st === "cool" && e.t > 40) return;
    if (e.st !== "here" && e.st !== "called" && w2.ext.some((r) => r.st === "here" || r.st === "called")) return;
    const s = b.dist(q.x, q.z) + (busyCops(w2, q.x, q.z, 55) ? 160 : 0) - (e.st === "here" || e.st === "called" ? 400 : 0);
    if (s < bs) {
      bs = s;
      o2 = i;
    }
  });
  return o2;
}
function* wash(b, force = -1) {
  const { w: w2, a } = b;
  b.claim("wash", 300);
  if (worth(a.inv) < 12e3) {
    for (const d of boxes(w2)) if (worth(d.s) > 1500 && b.dist(d.x, d.z) < 260) {
      if (b.dist(d.x, d.z) > 50) yield* b.travel(d.x, d.z, 4);
      if (yield* b.open(d)) {
        yield* b.wait(0.5);
        for (const k of ["dirty", "gold", "jewel", "stolen", "pack", "moon"]) b.grab(k);
        command(w2, a, "close", []);
      }
    }
  }
  {
    const d = kassan(b, 500, 90);
    if (d) yield* tomKassan(b, d);
  }
  if (worth(a.inv) < 1500) {
    b.drop("wash");
    return false;
  }
  const i = force >= 0 ? force : pickExt(b);
  if (i < 0) {
    b.drop("wash");
    return false;
  }
  const q = w2.m.extracts[i];
  b.say(`Jag tar pengarna till ${q.name.toLowerCase()}. M\xF6t mig d\xE4r!`, 60, "money");
  if (!(yield* b.travel(q.x, q.z, Math.max(1.5, q.r * 0.5), { park: 9 }))) {
    b.shun("x" + i, 100);
    b.drop("wash");
    return false;
  }
  const end = w2.t + 170;
  let hidden = null;
  while (w2.t < end) {
    yield* b.beat();
    const e = w2.ext[i];
    if (e.st === "idle") {
      if (w2.ext.some((r) => r.st === "called" || r.st === "here")) break;
      if (b.dist(q.x, q.z) > q.r * 0.8) yield* b.walk(q.x, q.z, q.r * 0.6);
      if (!(yield* b.act("call", i))) {
        yield* b.wait(1);
      }
      continue;
    }
    if (e.st === "here") {
      if (b.dist(q.x, q.z) > q.r * 0.85) {
        yield* b.walk(q.x, q.z, q.r * 0.7, { run: true });
      }
      if (yield* b.act("load", i)) {
        b.say("Pengarna \xE4r lastade!", 20, "money");
        b.drop("wash");
        return true;
      }
      yield* b.wait(0.5);
      continue;
    }
    if (e.st === "cool") break;
    if (!hidden) {
      hidden = b.cover(q.x, q.y, q.z, 14) ?? [q.x, q.z];
      yield* b.walk(hidden[0], hidden[1], 1);
    }
    if (!(yield* b.idle(Math.min(3, Math.max(0.3, e.t))))) break;
  }
  b.shun("x" + i, 60);
  b.drop("wash");
  return false;
}
var RISK = { narlivs: 0, mack: 0, guld: 1, klubb: 2, lager: 2, bank: 3 };
function jobList(b) {
  const { w: w2 } = b, gun = !!b.gun(10), tool2 = b.n("drill") || b.n("pickset");
  const o2 = [];
  for (const s of w2.m.shells) {
    const r = RISK[s.kind];
    if (r === void 0 || b.shunned("rob" + s.id) || taken2(b, "rob" + s.id) || r > 1 && (!gun || b.a.arm < 20 || b.a.hp < 85 || !b.n("bandage")) || r === 3 && b.skill < 2 || (w2.alarms.get(s.id)?.t ?? 0) > w2.t) continue;
    let v = 0;
    w2.m.heists.forEach((h, i) => {
      if (h.shell !== s.id || w2.heists[i].cool > w2.t) return;
      v += h.k === "register" ? 2e3 : h.k === "display" ? 3600 : h.k === "safe" ? tool2 ? 6e3 : 0 : h.k === "crates" ? 7500 : h.k === "vault" && b.n("drill") ? 3e4 : 0;
    });
    if (v < 1500) continue;
    if (busyCops(w2, s.x, s.z, 60)) v *= 0.15;
    o2.push({ s, v: v / (1 + r * 0.35) - b.dist(s.x, s.z) * 4 });
  }
  return o2.sort((p, q) => q.v - p.v);
}
function* clearGuards(b, s) {
  const { w: w2, a } = b;
  for (let n3 = 0; n3 < 5; n3++) {
    const g = [...w2.actors.values()].filter((q) => q.kind === "guard" && !q.gone && q.st === OK && q.npc?.shell === s.id).sort((p, q) => b.dist(p.mv.x, p.mv.z) - b.dist(q.mv.x, q.mv.z))[0];
    if (!g) return true;
    if (a.hp < 50) return false;
    if (!b.sees(g) || b.dist(g.mv.x, g.mv.z) > 16) yield* b.walk(g.mv.x, g.mv.z, 3, { run: false, t: 9, stop: () => b.sees(g) && b.dist(g.mv.x, g.mv.z) < 15 });
    if (!b.sees(g)) {
      yield* b.idle(0.5);
      continue;
    }
    b.spot(g);
    const e = w2.t + 12;
    yield* fight(b, () => g.st !== OK || w2.t > e);
  }
  return a.hp >= 50;
}
var copNear = (w2, x, z, r) => w2.players(COP).some((c) => c.st === OK && dist2(c.mv.x, c.mv.z, x, z) < r && (c.car ? w2.cars.get(c.car)?.siren : true));
function* klippForst(b, s) {
  const { w: w2, a } = b, q = larmet(w2, s.id), T2 = q ? plats3(w2, q.x, q.y, q.z) : null;
  if (!q || !T2 || T2.t < 0 || q.till > w2.t || q.vila > w2.t || a.wanted >= 1 || b.shunned("klipp" + s.id) || b.rnd() > (b.order?.k === "rob" ? 1 : [0.15, 0.55, 0.9][b.skill])) return false;
  b.shun("klipp" + s.id, 200);
  b.say(`Jag klipper larmet p\xE5 ${takNamn(w2.m, T2.t)} f\xF6rst.`, 90, "crime");
  return yield* b.use("klipp", s.id, q.x, q.y + 0.85, q.z, 2);
}
function* rob(b, s) {
  const { w: w2, a } = b;
  b.claim("rob" + s.id, 200);
  b.mem.rob = w2.t;
  const door = w2.m.doors.filter((d) => d.shell === s.id && d.lock === "none")[0] ?? { x: s.x, z: s.z, yaw: 0 };
  const out = Math.sign((door.x - s.x) * Math.sin(door.yaw) + (door.z - s.z) * Math.cos(door.yaw)) || 1;
  const ox = door.x + Math.sin(door.yaw) * out * 5, oz = door.z + Math.cos(door.yaw) * out * 5;
  if (!b.n("pickset") && !b.n("drill") && b.n("metal") >= 40 && b.n("tech") >= 2 && own2(w2, "wb1").some((d) => b.dist(d.x, d.z) < 70)) yield* craft(b, "pickset");
  b.say(`Jag tar ${s.name.toLowerCase()}. H\xE5ll utkik!`, 90, "crime");
  b.mask(false);
  if (!(yield* b.travel(ox, oz, 3, { park: 6 }))) {
    b.shun("rob" + s.id, 200);
    b.drop("rob" + s.id);
    return false;
  }
  const wait = w2.t + 25;
  while (w2.t < wait && w2.players(COP).some((c2) => c2.st === OK && dist2(c2.mv.x, c2.mv.z, a.mv.x, a.mv.z) < 55 && b.sees(c2))) yield* b.idle(1.5);
  if (w2.t >= wait) {
    b.shun("rob" + s.id, 120);
    b.drop("rob" + s.id);
    return false;
  }
  if (yield* klippForst(b, s)) {
    yield* b.walk(ox, oz, 3, { run: true, t: 60 });
    if (b.vis) return false;
  }
  b.mask(true);
  b.mem.masked = w2.t;
  const t0 = w2.t, lim = [26, 38, 36][b.skill] + (RISK[s.kind] > 1 ? 30 : 0) + /* utan siren har vi tid på oss */
  (klippt(w2, s.id) ? 25 : 0);
  const list2 = w2.m.heists.map((h, i) => ({ h, i })).filter((q) => q.h.shell === s.id).sort((p, q) => dist2(p.h.x, p.h.z, door.x, door.z) - dist2(q.h.x, q.h.z, door.x, door.z));
  let got = 0;
  if (RISK[s.kind] === 2 && !(yield* clearGuards(b, s))) {
    b.shun("rob" + s.id, 300);
    b.drop("rob" + s.id);
    return false;
  }
  if (list2.some((q) => q.h.k === "vault") && b.n("drill")) {
    const d = w2.m.doors.findIndex((q) => q.shell === s.id && q.lock === "vault");
    if (d >= 0 && !w2.doors[d].open) {
      const q = w2.m.doors[d];
      yield* b.use("drill", d, q.x, q.y + 1.15, q.z, 2.4, { own: 1e6 + d });
    }
  }
  for (const { h, i } of list2) for (let n3 = 0; n3 < 5; n3++) {
    b.mem.masked = w2.t;
    const u = heistUse(w2, a, i);
    if (!u || u.k === "info" || b.skill > 1 && got && copNear(w2, s.x, s.z, 70) || /* den slipade går när sirenerna hörs */
    w2.t - t0 > lim + (h.k === "vault" ? 60 : 0)) break;
    if (!(yield* b.use(u.k, i, h.x, h.y + (h.k === "safe" ? 0.6 : 1), h.z, h.r + 0.7, { t: 16 }))) break;
    got++;
  }
  b.trace(`r\xE5n klart: ${got} grepp p\xE5 ${(w2.t - t0).toFixed(0)} s`);
  b.drop("rob" + s.id);
  if (!got) {
    b.shun("rob" + s.id, 240);
    return false;
  }
  b.say("Klart! Vi drar!", 30, "crime");
  const H4 = home(b) ?? w2.m.hideout, c = b.findCar(60);
  if (c) yield* b.board(c);
  b.mem.masked = w2.t - 3;
  if (worth(a.inv) > 12e3 && !taken2(b, "wash")) return yield* wash(b);
  yield* b.travel(H4.x, H4.z + 6, 8, { fast: true });
  return true;
}
function away(b) {
  const { w: w2, a } = b, G2 = w2.grid, dx = a.mv.x - b.fx, dz = a.mv.z - b.fz, an = Math.atan2(dz, dx);
  let o2 = [a.mv.x + dx, a.mv.z + dz], bs = -1e9;
  const H4 = home(b) ?? w2.m.hideout;
  for (let i = 0; i < 16; i++) {
    const t = an + (i % 8 - 3.5) / 3.5 * 1.9, r = i < 8 ? 24 : 42, x = a.mv.x + Math.cos(t) * r, z = a.mv.z + Math.sin(t) * r;
    const p = G2.spot(x, z, 3);
    if (!p) continue;
    const h = G2.h[G2.idx(p[0], p[1])];
    const seen = w2.col.los(b.fx, b.fy + 1.6, b.fz, p[0], h + 1.2, p[1], F_SIGHT);
    const s = dist2(p[0], p[1], b.fx, b.fz) + (seen ? 0 : 26) + (inCity2(p[0], p[1]) ? 0 : 8) - dist2(p[0], p[1], H4.x, H4.z) * 0.12 + b.rnd(0, 8);
    if (s > bs) {
      bs = s;
      o2 = p;
    }
  }
  return o2;
}
function* flee(b) {
  const { w: w2, a } = b, t0 = w2.t, tak = b.rnd() < [0.35, 0.6, 0.75][b.skill];
  b.say(`Polisen jagar mig vid ${w2.place(a.mv.x, a.mv.z)}!`, 45, "bad");
  while (w2.t - t0 < 100) {
    yield* b.beat();
    if (a.mv.tn) {
      yield* undan(b);
      continue;
    }
    if (paTaket(b)) {
      if (yield* undanTak(b)) break;
      continue;
    }
    const T2 = flyktvag(b);
    if (T2) {
      b.say("Jag tar tunneln!", 40, "bad");
      if (yield* genom(b, T2)) continue;
    }
    if (w2.t - b.seen > 9 && a.hurtT > 6) break;
    if (a.car && a.seat === 0) {
      const c = b.car();
      let g = w2.m.nav[0], bs = -1e9;
      for (let i = 0; i < 26; i++) {
        const n3 = w2.rng.pick(w2.m.nav), d = dist2(n3.x, n3.z, c.x, c.z);
        if (d < 90 || d > 320) continue;
        const s = dist2(n3.x, n3.z, b.fx, b.fz) - d * 0.25 + (inCity2(n3.x, n3.z) ? 0 : 50);
        if (s > bs) {
          bs = s;
          g = n3;
        }
      }
      const ok = yield* b.drive(g.x, g.z, 14, { fast: true, t: 45, stop: () => w2.t - b.seen > 16 });
      if (!ok && a.car) yield* b.alight();
      continue;
    }
    if (tak) {
      const u = flyktUpp(b);
      if (u >= 0) {
        const f = w2.m.tak.vagar[u];
        b.shun("takflykt", 70);
        b.say("Jag tar taket!", 40, "bad");
        const ok = yield* taLeder(b, [{ v: u, upp: true }], { run: true, kant: true, stop: () => {
          const q = b.target();
          return b.vis && !!q && a.mv.lad <= 0 && a.mv.y < f.a[1] + 1 && dist2(q.mv.x, q.mv.z, f.a[0], f.a[2]) < b.dist(f.a[0], f.a[2]) - 1;
        } });
        if (!ok) b.shun("led" + u, 40);
        continue;
      }
    }
    if (w2.t > (b.mem.noCar ?? 0)) {
      const c = b.findCar(20);
      if (c && dist2(c.x, c.z, b.fx, b.fz) > b.dist(c.x, c.z) + 5) {
        if (yield* b.board(c)) continue;
      }
      b.mem.noCar = w2.t + 12;
    }
    const p = away(b), e = w2.t + 7;
    yield* b.walk(p[0], p[1], 1.6, { run: true, t: 8, stop: () => w2.t > e });
  }
  if (a.hp < 70) yield* b.heal(85);
  return true;
}
function* fight(b, stop) {
  const { w: w2, a } = b, t0 = w2.t;
  let next = 0;
  while (w2.t - t0 < 60) {
    yield* b.beat();
    const q = b.target();
    if (!q || q.st !== OK || stop?.()) return true;
    const d = b.dist(q.mv.x, q.mv.z), k = b.gun(d);
    if (a.hp < 38 && b.n("bandage") + b.n("medkit") > 0 && w2.t > next) {
      next = w2.t + 14;
      const c = b.cover(b.fx, b.fy, b.fz, 11);
      if (c && (yield* b.walk(c[0], c[1], 0.8, { run: true, t: 5 }))) yield* b.heal(60);
      continue;
    }
    if (!k && d > 4) return false;
    if (a.car) {
      yield* b.alight();
      continue;
    }
    if (b.vis) {
      b.shoot(q);
      if (!k) b.go(q.mv.x - a.mv.x, q.mv.z - a.mv.z, true);
      else b.dance(q, k === "shotgun" || k === "pump" ? 6 : k === "smg" ? 11 : k === "hunter" ? 40 : 17);
      yield;
      continue;
    }
    const lost = w2.t - b.seen;
    if (lost > 9) {
      b.reload();
      yield;
      return true;
    }
    b.reload();
    if (lost < 2.2 || b.skill < 1 && lost < 5 || paTaket(b) || ovan(plats3(w2, b.fx, b.fy, b.fz))) {
      b.lookAt(b.fx, b.fy + 1.3, b.fz, 7);
      yield;
      continue;
    }
    yield* b.walk(b.fx, b.fz, 2, { t: 5, run: false, stop: () => b.vis || !!stop?.() });
    if (!b.vis && b.dist(b.fx, b.fz) < 3) {
      yield* b.idle(2);
      return true;
    }
  }
  return true;
}
function* revive(b, q) {
  b.claim("up" + q.id, 20);
  b.say(`H\xE5ll ut ${q.name}, jag kommer!`, 20);
  const ok = yield* b.use("revive", q.id, q.mv.x, q.mv.y + 0.3, q.mv.z, 1.9, { t: 26 });
  b.drop("up" + q.id);
  return ok;
}
var suspicious = (b) => b.a.wanted >= 1 || b.a.mask && inCity2(b.a.mv.x, b.a.mv.z) || b.w.armed(b.a);
function crimeScan(b) {
  const { w: w2, a } = b;
  let o2 = null, bs = 1e9;
  b.foes = 0;
  const raid2 = w2.bases.some((q) => q.state === "raid" && b.dist(q.x, q.z) < q.r + 25), hot = suspicious(b) || raid2;
  for (const q of w2.actors.values()) {
    if (q.gone || q.st !== OK || q.kind !== "pl" && q.kind !== "guard" || q.team === CRIME) continue;
    const d = b.dist(q.mv.x, q.mv.z), hit = a.lastHit === q.id && w2.t - a.lastHitT < 5;
    if (d > 95 || !hit && w2.dold(a, q)) continue;
    const g = q.kind === "guard";
    if (g && q.npc?.tgt !== a.id && !hit) continue;
    if (!hit && !b.sees(q)) continue;
    if (!g) {
      b.mem.cop = w2.t;
      b.say(`Polis vid ${w2.place(q.mv.x, q.mv.z)}`, w2.players(CRIME).some((p) => !p.bot && dist2(p.mv.x, p.mv.z, q.mv.x, q.mv.z) < 70) ? 40 : 150, "bad", "polis");
    }
    if (!g && !hot && !hit && !(q.act?.k === "cuff" && q.act.id === a.id)) continue;
    b.foes++;
    const s = d * (hit ? 0.5 : 1);
    if (s < bs) {
      bs = s;
      o2 = q;
    }
  }
  if (o2) b.spot(o2);
  else b.vis = false;
}
var brave = (b) => {
  const { w: w2, a } = b;
  if (!b.gun(15) || a.hp < 36 + (b.skill < 1 ? 25 : 0)) return false;
  const mates = w2.players(CRIME).filter((q) => q !== a && q.st === OK && b.dist(q.mv.x, q.mv.z) < 40).length;
  return b.foes <= 1 + mates || b.dist(b.fx, b.fz) < 9;
};
function* evacuate(b, x, z) {
  const { w: w2, a } = b;
  b.say("Razzia p\xE5 v\xE4g! Jag r\xE4ddar det viktigaste.", 60, "bad");
  for (const d of boxes(w2)) if (worth(d.s) > 800 && dist2(d.x, d.z, x, z) < 20 && b.dist(d.x, d.z) < 70) {
    if (yield* b.open(d)) {
      yield* b.wait(0.4);
      for (const k of ["dirty", "gold", "jewel", "stolen", "pack", "moon", "gpu"]) b.grab(k);
      command(w2, a, "close", []);
    }
  }
  for (const d of saljluckor(w2)) if (worth(d.s) > 500 && dist2(d.x, d.z, x, z) < 20 && b.dist(d.x, d.z) < 50) yield* tomLuckan(b, d);
  for (const d of own2(w2, "packer")) if (count(d.s, "pack") > 5 && b.dist(d.x, d.z) < 30) yield* empty(b, d, ["pack"]);
  const T2 = b.dist(x, z) < 16 ? flyktvag(b, 30) : null;
  if (T2) {
    b.say("Jag tar tunneln ut!", 40, "bad");
    yield* genom(b, T2);
  }
  b.fx = x;
  b.fz = z;
  b.fy = a.mv.y;
  for (let i = 0; i < 3 && b.dist(x, z) < 60; i++) {
    const p = away(b);
    yield* b.walk(p[0], p[1], 2, { run: true, t: 12 });
  }
  b.mem.evac = w2.t + 60;
  return true;
}
function bank(b) {
  const { w: w2, a } = b, S3 = sitsar(w2.m);
  let o2 = -1, bs = 42;
  S3.forEach((s, i) => {
    const d = b.dist(s.x, s.z);
    if (d > 42 || Math.abs(s.y - a.mv.y) > 1.2 || b.shunned("bank" + i) || w2.sitsTagen(s.x, s.z, s.y)) return;
    let folk = 0;
    for (const q of w2.actors.values()) if (q.kind === "ped" && !q.gone && dist2(q.mv.x, q.mv.z, s.x, s.z) < 9) folk++;
    const v = d - Math.min(4, folk) * 5;
    if (v < bs) {
      bs = v;
      o2 = i;
    }
  });
  return o2;
}
function ombyte(b, max) {
  const { w: w2, a } = b, L = w2.m.klad.filter((q) => q.t === CRIME);
  for (const d of own2(w2, "garderob")) L.push({ n: "g" + d.id, pris: 0, x: d.x, y: d.y, z: d.z });
  let o2 = null, bs = max;
  for (const q of L) {
    const d = b.dist(q.x, q.z) + (q.pris ? 12 : 0);
    if (d < bs && !b.shunned("klad" + q.n) && !/låst|behöver/.test(kladNej(w2, a, q))) {
      bs = d;
      o2 = q;
    }
  }
  return o2;
}
function* bytOm(b, q) {
  const { w: w2, a } = b;
  b.shun("klad" + q.n, 90);
  b.mask(false);
  const s = b.stand(q.x, q.y + 1, q.z, 2.4);
  if (!(yield* b.walk(s?.[0] ?? q.x, s?.[1] ?? q.z, s ? 0.5 : 1.8, { run: true, t: 30, stop: () => b.vis }))) return false;
  if (w2.armed(a)) {
    const i = a.inv.findIndex((v, j) => j < 6 && !(v && GUNS[v.k]));
    if (i < 0) return false;
    command(w2, a, "sel", [i]);
    yield* b.wait(0.4);
  }
  const e = w2.t + 5;
  while (a.seenT <= OSEDD && w2.t < e) {
    if (b.vis) return false;
    b.lookAt(q.x, q.y + 1.2, q.z);
    yield;
  }
  const har3 = kladsel(a.look).join(), V = STILAR.filter((v) => v.p.join() !== har3);
  command(w2, a, "klad", V[Math.floor(b.rnd(0, V.length - 0.01))].p);
  if (!a.act) return false;
  b.say("Jag byter om. Ge mig en sekund.", 90, "crime");
  while (a.act?.k === "klad") {
    b.lookAt(q.x, q.y + 1.2, q.z);
    yield;
  }
  return true;
}
function* lieLow(b) {
  if (!b.a.car && b.w.t - b.seen > 4) {
    const q = ombyte(b, 70);
    if (q && (yield* bytOm(b, q)) && b.a.wanted < 1) return true;
  }
  const { w: w2, a } = b, i = !a.car && w2.t - b.seen > 4 && !w2.players(COP).some((c) => c.st === OK && b.dist(c.mv.x, c.mv.z) < 25) ? bank(b) : -1;
  b.mask(false);
  if (i >= 0) {
    const s = sitsar(w2.m)[i];
    b.shun("bank" + i, 60);
    if ((yield* b.use("sitt", i, s.x, s.y + 0.55, s.z, 1.8, { t: 20 })) && a.sits) {
      b.say("Jag sitter still en stund. De k\xE4nner inte igen mig h\xE4r.", 90, "crime");
      while (a.sits && a.wanted >= 1) yield;
      w2.res(a);
      return true;
    }
  }
  const H4 = home(b) ?? b.w.m.hideout;
  yield* b.travel(H4.x, H4.z + 7, 6, { fast: true });
  const g = a.car || b.vis ? null : ombyte(b, 26);
  if (g && a.wanted >= 1) yield* bytOm(b, g);
  if (!inCity2(a.mv.x, a.mv.z)) return true;
  return yield* b.idle(8);
}
function crimePlan(b, min2) {
  const { w: w2, a } = b, t = w2.t, M = b.mind;
  const mk4 = (n3, pr, g, hold = pr) => ({ n: n3, pr, g, hold });
  const danger = b.vis || t - b.seen < 3 && b.foe !== 0, hot = a.wanted >= 1;
  if (danger && b.vis) {
    const q = b.target();
    if (q && min2 < 88 && !a.car && brave(b)) return mk4("strid", 88, () => fight(b));
    if (q && min2 < 86 && !(a.car && b.dist(q.mv.x, q.mv.z) > 60)) return mk4("flyr", 86, () => flee(b));
  }
  if (min2 < 84) {
    for (const q of w2.players(CRIME)) if (q !== a && q.st === DOWN && b.dist(q.mv.x, q.mv.z) < 60 && !taken2(b, "up" + q.id) && !(danger && b.dist(b.fx, b.fz) < 22)) return mk4("hj\xE4lper", 84, () => revive(b, q));
  }
  if (min2 < 78 && !danger && a.hp < 55 && b.n("bandage") + b.n("medkit") > 0) return mk4("l\xE4gger om", 78, () => b.heal(80));
  if (min2 < 56 && !danger && a.hp < 78 && b.n("bandage") > 0 && !a.car) return mk4("l\xE4gger om", 56, () => b.heal(80));
  if (min2 < 56 && !danger && b.n("bandage") < 2 && b.n("cloth") >= 24 && !a.car) return mk4("g\xF6r f\xF6rband", 56, () => craft(b, "bandage"));
  if (min2 < 74) {
    for (const q of w2.bases) if ((q.state === "wait" || q.state === "ready" || q.state === "raid" && b.dist(q.x, q.z) < 40) && t > (b.mem.evac ?? 0) && b.dist(q.x, q.z) < 90) {
      let v = 0;
      for (const d of [...boxes(w2), ...egna(w2)]) if (dist2(d.x, d.z, q.x, q.z) < 20) v += worth(d.s);
      if (q.state === "raid" && b.gun(15) && b.skill > 0 && a.hp > 60) continue;
      if (v > 800 || q.state !== "ready") return mk4("evakuerar", 74, () => evacuate(b, q.x, q.z));
    }
  }
  const mine = worth(a.inv);
  if (min2 < 72 && mine > (hot ? 3e3 : 6500)) {
    const i = w2.ext.findIndex((e, j) => (e.st === "called" || e.st === "here") && b.dist(w2.m.extracts[j].x, w2.m.extracts[j].z) < (e.st === "here" ? e.t * 4.5 : 260) && !b.shunned("x" + j));
    if (i >= 0) return mk4("till \xF6verl\xE4mningen", 72, () => wash(b, i), 73);
  }
  const luft = b.order ? 82 : 70;
  if (min2 < luft && !(danger && b.vis)) {
    const d = dronMal(b);
    if (d) return mk4("skjuter p\xE5 dr\xF6naren", luft, () => skjutNer(b, d));
  }
  if (min2 < 66 && hot && inCity2(a.mv.x, a.mv.z)) return mk4("drar sig undan", 66, () => lieLow(b));
  const left0 = w2.match.mode === "match" ? (w2.match.days - w2.day + 1) * 720 - w2.time : 1e9, rigs = left0 > 600 ? own2(w2, "rig").reduce((n3, d) => n3 + 4 - count(d.s, "gpu"), 0) - b.n("gpu") : 0;
  if (min2 < 61 && rigs > 0 && !hot && !taken2(b, "gpu") && !b.shunned("shopostervik")) {
    const spare = powerLeft(w2) - b.n("gpu") * 3, purse = b.n("dirty") + stashCash(b);
    if (spare > 3.5 && purse > 4300) return mk4("k\xF6per grafikkort", 61, function* () {
      b.claim("gpu", 150);
      const n3 = Math.min(rigs, Math.floor(spare / 3), Math.floor((purse - 1300) / 2600));
      yield* fetchCash(b, n3 * 2600 + 800);
      return yield* shopRun(b, "ostervik", [["gpu", Math.min(n3, Math.floor((b.n("dirty") - 400) / 2600))]], 400);
    }, 63);
  }
  const left = w2.match.mode === "match" ? (w2.match.days - w2.day + 1) * 720 - w2.time : 1e9, late = left < 330;
  const all = mine + stashWorth(w2);
  if (min2 < 62 && !taken2(b, "wash") && t > (b.mem.wash ?? 0) && all > (late ? 2e3 : [17500, 16500, 11500][b.skill] - (w2.bases.some((q) => q.ev > 40) ? 4e3 : 0))) {
    b.mem.wash = t + 45;
    return mk4("tv\xE4ttar", 62, () => wash(b), 73);
  }
  if (min2 < 60) {
    const packs = b.n("pack") * 100 + b.n("moon") * 400 + (own2(w2, "packer").length ? 0 : b.n("weed") * 60);
    if (packs > (late ? 800 : 3400) && t > (b.mem.sell ?? 0)) {
      const L = snal(b);
      if (L) return mk4("fyller luckan", 60, () => fyllLuckan(b, L), 64);
      b.mem.sell = t + 25;
      return mk4("s\xE4ljer", 60, () => sell(b), 64);
    }
  }
  if (min2 < 57) {
    const l = [...w2.conts.values()].filter((c) => c.k === "bag" && !b.shunned("b" + c.id) && b.dist(c.x, c.z) < 38 && c.s.some((s) => s && (USEFUL[s.k] ?? 0) >= 6)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0];
    if (l && b.room() > 2 && (l.team === CRIME ? !taken2(b, "b" + l.id) : true)) {
      b.shun("b" + l.id, 25);
      return mk4("plockar upp", 57, () => rummage(b, l));
    }
  }
  if (min2 < 56) {
    const c = chore(b);
    if (c && c.pr > min2) return mk4(c.n, c.pr, c.g);
  }
  const hum = w2.players(CRIME).some((p) => !p.bot), hb = humanBase(b), robber = a.slot % 2 === 1;
  if (min2 >= 50) return null;
  const R3 = w2.bases.find((q) => q.state === "raid"), gap = R3 ? 60 : (robber ? 120 : 270) - b.skill * 20;
  if (a.hp >= 55 && !hot && t > 100 + (robber ? 60 : 260) && t - (b.mem.rob ?? -1e3) > gap && t - M.heist > 60 && (!robber || t > (b.mem.robT ?? 0))) {
    b.mem.robT = t + 20;
    const j = jobList(b)[0];
    if (j && j.v > 900) {
      M.heist = t;
      return mk4("r\xE5nar", 50, () => rob(b, j.s), 70);
    }
  }
  if (!hot && !b.gun(12) && t > [340, 280, 150][b.skill] && t > (b.mem.arm ?? 0)) {
    b.mem.arm = t + 90;
    const g = arm(b);
    if (g) return mk4("skaffar vapen", 49, g, 63);
  }
  const seedless = own2(w2, "planter").some((d) => d.pl.some((p) => !p)) && !b.n("seed");
  const S3 = hb || hum && t < 260 && !M.site ? null : site(b);
  const fuel = fuelLow(b);
  const cash = b.n("dirty");
  if (!hot && fuel && cash + stashCash(b) > 330 && !taken2(b, "skrothandel")) return mk4("k\xF6per bensin", 48, function* () {
    b.claim("skrothandel", 90);
    if (b.n("dirty") < 660) yield* fetchCash(b, 1400);
    return yield* shopRun(b, "skrot", skrotList(b, S3 && cash > 1400 ? lack(b, 8) : {}));
  }, 63);
  if (seedless && cash > 500 && t > (b.mem.seed ?? 0) && !taken2(b, "fr\xF6n")) {
    b.mem.seed = t + 60;
    return mk4("k\xF6per fr\xF6n", 47, function* () {
      b.claim("fr\xF6n", 150);
      return yield* shopRun(b, nearVillage(b, ["bjorkby", "tallmo", "strandnas"]), [["seed", 3]]);
    }, 63);
  }
  if (S3 && !siege(w2, S3.x, S3.z)) {
    const l = nextSteps(w2, S3, 9, (q) => b.shunned("s" + q.id) || taken2(b, "s" + q.id)), T2 = !hot && left0 > 420 ? tunnelbehov(b, S3) : null;
    if (T2 && !T2.wood && !T2.metal && min2 < 45) return mk4("gr\xE4ver tunnel", 45, () => tunnla(b, S3), 52);
    if (T2 && !l.length && min2 < 40) return mk4("samlar", 40, () => procure(b, T2), 48);
    if (l.length) {
      if (b.name !== "samlar" && l.some((q) => can(b, q))) return mk4("bygger", 44, () => construct(b), 52);
      const need = lack(b, w2.t < 90 ? 7 : 11);
      if (T2) {
        for (const k of ["wood", "metal"]) if (T2[k]) need[k] = Math.max(need[k] ?? 0, T2[k]);
      }
      if (Object.keys(need).length) return mk4("samlar", 40, () => procure(b, need), 48);
    }
  }
  if (hum && t > (b.mem.help ?? 0)) {
    b.mem.help = t + 30;
    const n3 = b.n("wood") < 800 ? "wood" : b.n("stone") < 700 ? "stone" : b.n("metal") < 500 ? "metal" : "";
    const box = [...w2.deps.values()].find((d) => d.team === CRIME && (d.k === "cupboard" || d.k === "box2" || d.k === "box1") && nItems(d.s) < d.s.length - 1);
    if (box && b.n("wood") + b.n("stone") + b.n("metal") > 900) return mk4("l\xE4mnar material", 43, function* () {
      if (b.dist(box.x, box.z) > 60) yield* b.travel(box.x, box.z, 5);
      if (!(yield* b.open(box))) return false;
      yield* b.wait(0.4);
      for (const k of ["wood", "stone", "metal", "tech"]) b.put(k, Math.max(0, b.n(k) - (k === "wood" ? 120 : 60)));
      command(w2, a, "close", []);
      b.say("Jag la material i l\xE5dan", 60, "good");
      return true;
    });
    if (n3) return mk4("samlar", 39, () => harvest(b, n3, b.n(n3) + 520));
  }
  if (min2 < 20) return mk4("letar", 20, () => scavenge(b));
  return null;
}
var nearVillage = (b, l) => l.map((k) => b.w.m.villages.find((v) => v.key === k)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0].key;
function arm(b) {
  const m = b.n("metal"), c = b.n("dirty");
  if (m >= 260 && b.n("wood") >= 40 && b.n("tech") >= 3 && b.n("stone") >= 40) return function* () {
    if (!(yield* craft(b, "pistol"))) return false;
    yield* craft(b, "powder");
    yield* craft(b, "a9", 2);
    return true;
  };
  if (c > 2900 && !b.shunned("shopskrot")) return () => shopRun(b, "skrot", [["shotgun", 1], ["a12", 2], ["vest1", 1]]);
  if (c > 3300) return () => shopRun(b, "strandnas", [["pistol", 1], ["a9", 2]]);
  return null;
}

// src/shared/sim/botcop.ts
var taken3 = (b, k) => {
  const c = b.mind.claims.get(k);
  return !!c && c.by !== b.a.id && c.t > b.w.t && b.w.actors.has(c.by);
};
var CRIMES = /* @__PURE__ */ new Set(["hgrab", "hpick", "hdrill", "pick", "drill", "van", "mug", "carpick", "strip", "load"]);
var human = (w2) => w2.players(COP).some((p) => !p.bot);
function suspect(b, q) {
  const { w: w2, a } = b, M = b.mind;
  if (q.st === DOWN) return true;
  const base = w2.bases.some((r) => r.state === "raid" && dist2(r.x, r.z, q.mv.x, q.mv.z) < r.r + 16);
  const c = q.car ? w2.cars.get(q.car) : null;
  const hit = a.lastHit === q.id && w2.t - a.lastHitT < 8;
  if (q.wanted >= 1 || w2.armed(q) || q.mask && inCity2(q.mv.x, q.mv.z) || q.act && CRIMES.has(q.act.k) || base || hit || c && c.team === COP) {
    M.tips.set("s" + q.id, w2.t);
    return true;
  }
  return w2.t - (M.tips.get("s" + q.id) ?? -99) < 20;
}
function copScan(b) {
  const { w: w2, a } = b;
  let o2 = null, bs = 1e9;
  b.foes = 0;
  const R3 = w2.bases.find((q) => q.state === "raid" && b.dist(q.x, q.z) < q.r + 40);
  for (const q of w2.players(CRIME)) {
    if (q.gone || q.st === DEAD || q.st === JAIL) continue;
    const d = b.dist(q.mv.x, q.mv.z);
    if (a.dr && d > 26 && a.lastHit !== q.id || d > (q.car && b.foe !== q.id ? 60 : 115) || w2.dold(q, a) || !b.sees(q) || !suspect(b, q)) continue;
    if (R3 && q.st === OK && d > 20 && !(d < 50 && w2.armed(q)) && !(a.lastHit === q.id && w2.t - a.lastHitT < 6)) continue;
    if (q.st === OK) b.foes++;
    const s = d * (q.st === DOWN ? 0.6 : 1) * (a.lastHit === q.id && w2.t - a.lastHitT < 4 ? 0.5 : 1);
    if (s < bs) {
      bs = s;
      o2 = q;
    }
  }
  if (o2) {
    b.spot(o2);
    b.say(o2.st === DOWN ? `Misst\xE4nkt ligger vid ${w2.place(o2.mv.x, o2.mv.z)}` : `Jag ser ${o2.mask ? "en maskerad" : "en misst\xE4nkt"} vid ${w2.place(o2.mv.x, o2.mv.z)}`, 45, "cop");
  } else b.vis = false;
  if (w2.col.gangar.length && !a.car && !a.mv.tn && w2.rng.chance(0.04)) {
    for (const d of w2.deps.values()) if (d.k === "tunnel" && d.v === 1 && !d.hitt && d.team === CRIME && b.dist(d.x, d.z) < 2.6 && Math.abs(d.y - a.mv.y) < 1.5) hitta(w2, d, a);
  }
  const l = w2.bases;
  if (l.length) {
    const q = l[w2.tick % l.length];
    if (!b.mind.known.has(q.id) && b.dist(q.x, q.z) < 62) {
      const e = w2.eye(a);
      if (w2.col.los(e.x, e.y + 0.5, e.z, q.x, q.y + 2.6, q.z, F_MOVE) || b.dist(q.x, q.z) < q.r + 9) {
        b.mind.known.add(q.id);
        b.say(`Det st\xE5r ett hus vid ${w2.place(q.x, q.z)}. Vi borde kolla det.`, 120, "cop");
      }
    }
  }
}
function* cuff(b, q) {
  const { w: w2 } = b;
  b.claim("cuff" + q.id, 12);
  const t = w2.t + 14;
  while (w2.t < t && !q.car && (q.st === DOWN || q.st === OK && (q.stun > 0.2 || q.hands))) {
    if (yield* b.use("cuff", q.id, q.mv.x, q.mv.y + 0.5, q.mv.z, 1.9, { t: 8 })) {
      b.drop("cuff" + q.id);
      b.say(`${q.name} \xE4r gripen!`, 10, "good");
      return true;
    }
    yield;
  }
  b.drop("cuff" + q.id);
  return false;
}
var gain = (b, x, z) => {
  const R3 = onRoad(b.w.m, x, z);
  return b.dist(x, z) - dist2(R3.x, R3.z, x, z);
};
var keen = (b, car) => (car ? [7, 10, 14] : [6, 8, 11])[b.skill];
function* efter(b) {
  const { w: w2, a } = b, R3 = w2.bases.some((r) => r.state === "raid" && dist2(r.x, r.z, b.fx, b.fz) < r.r + 10);
  if (!(yield* till(b, b.fx, b.fy + 1, b.fz, 3, { bryt: R3, stop: () => b.vis && b.dist(b.fx, b.fz) < 7 && Math.abs(b.fy - a.mv.y) < 1.6 || w2.t - b.seen > keen(b, false) })) && !b.vis) b.shun("upp", 9);
  return true;
}
var annan = (b) => b.dist(b.fx, b.fz) < 13 && !b.a.car && !b.shunned("upp") && (uppe(b) || Math.abs(b.fy - b.a.mv.y) > 1.9 && hogt(b.w, b.fx, b.fy + 1, b.fz));
function* chase(b) {
  const { w: w2, a } = b, t0 = w2.t;
  let next = 0;
  while (w2.t - t0 < 150 && a.st === OK) {
    yield* b.beat();
    const q = b.target();
    if (!q) return true;
    const tak = takJakt(b);
    if (tak) lyssna(b, q);
    const lost = w2.t - b.seen, d = b.dist(q.mv.x, q.mv.z), dy = Math.abs(q.mv.y - a.mv.y), D7 = Math.hypot(d, dy), easy = !q.car && (q.st === DOWN || q.stun > 0.6 || q.hands) && (!a.mv.tn || a.mv.tn === q.mv.tn);
    if (!easy && (a.mv.tn ? !b.vis || d > 7.5 && !w2.armed(q) : lost > 0.6 && hal(b))) {
      yield* jagaNere(b, q);
      if (a.mv.tn || w2.t - b.seen <= keen(b, false)) continue;
      return false;
    }
    if (lost > keen(b, !!a.car) * (tak ? 2.6 : 1)) return false;
    if (easy && d < 60) {
      if (a.car) {
        yield* b.alight();
        continue;
      }
      if (hanger(b, q)) {
        yield* underStegen(b, q);
        continue;
      }
      if (!(yield* cuff(b, q))) yield* b.wait(0.2);
      continue;
    }
    if (q.car) {
      const c = w2.cars.get(q.car), v = Math.hypot(c.vx, c.vz);
      if (d < 9 && v < 2.4) {
        if (a.car) {
          yield* b.alight();
          continue;
        }
        yield* b.use("drag", q.id, c.x, c.y + 0.9, c.z, 2.7, { t: 4, own: c.id });
        continue;
      }
      if (a.car && a.seat === 0) {
        if (!b.car().siren) command(w2, a, "siren", []);
        yield* b.drive(q.mv.x, q.mv.z, 3, { fast: true, t: 40, chase: () => q.car ? q : null, goal: () => [b.fx, b.fz], stop: () => {
          const k = q.car ? w2.cars.get(q.car) : null;
          return !k || w2.t - b.seen > keen(b, true) || b.dist(k.x, k.z) < 8.5 && Math.hypot(k.vx, k.vz) < 2;
        } });
        continue;
      }
      if (a.car) {
        yield;
        continue;
      }
      const mine = b.findCar(46);
      if (mine) {
        if (yield* b.board(mine)) continue;
      }
      if (b.vis && w2.armed(q) && d < 45) {
        b.shoot(q);
        yield;
        continue;
      }
      b.say(`Misst\xE4nkt i bil p\xE5 v\xE4g mot ${w2.place(b.fx, b.fz)}!`, 20, "cop");
      yield* b.walk(b.fx, b.fz, 4, { run: true, t: 4 });
      continue;
    }
    if (a.car) {
      if (d < 24 || a.seat !== 0 || gain(b, b.fx, b.fz) < 14) {
        yield* b.alight();
        continue;
      }
      if (!b.car().siren) command(w2, a, "siren", []);
      yield* b.drive(b.fx, b.fz, 12, { fast: true, t: 20, goal: () => [b.fx, b.fz], stop: () => b.dist(q.mv.x, q.mv.z) < 20 || !!q.car || w2.t - b.seen > keen(b, true) });
      if (!q.car) yield* b.alight();
      continue;
    }
    const armed = w2.armed(q) || a.lastHit === q.id && w2.t - a.lastHitT < 9 || q.wanted >= 3 && b.skill > 0 && d > 12;
    if (armed) {
      if (a.hp < 36 && b.n("bandage") + b.n("medkit") > 0 && w2.t > next) {
        next = w2.t + 15;
        const c = b.cover(b.fx, b.fy, b.fz, 11);
        if (c && (yield* b.walk(c[0], c[1], 0.8, { run: true, t: 5 }))) yield* b.heal(62);
        continue;
      }
      if (b.vis) {
        b.shoot(q);
        b.dance(q, 14);
        yield;
        continue;
      }
      b.reload();
      if (lost < 1.6) {
        b.lookAt(b.fx, b.fy + 1.3, b.fz);
        yield;
        continue;
      }
      if (a.mv.tn) {
        yield* jagaNere(b, q);
        continue;
      }
      if (tak) {
        yield* jagaTak(b, q);
        continue;
      }
      if (annan(b)) {
        yield* efter(b);
        continue;
      }
      yield* b.walk(b.fx, b.fz, 2, { t: 3, stop: () => b.vis });
      if (!b.vis && b.dist(b.fx, b.fz) < 3) yield* b.idle(1.2);
      continue;
    }
    if (d > 45 && !tak && gain(b, b.fx, b.fz) > 35) {
      const c = b.findCar(20);
      if (c && (yield* b.board(c))) continue;
    }
    const zap = (a.inv.find((s) => s?.k === "taser")?.d ?? 0) > 0 || b.n("atz") > 0;
    if (!b.vis || D7 > 9) b.mem.zap = w2.t;
    if (b.vis && D7 < 0.8 && !a.mv.tn) {
      const v = d > 0.1 ? Math.atan2(a.mv.x - q.mv.x, a.mv.z - q.mv.z) : a.id * 2.4;
      b.lookAt(q.mv.x, q.mv.y + 1.1, q.mv.z);
      b.go(Math.sin(v), Math.cos(v));
      yield;
      continue;
    }
    if (b.vis && D7 < 8.2 && zap && q.mv.lad < LINA) {
      if (w2.t - (b.mem.zap ?? 0) > [1, 0.6, 0.2][b.skill]) b.shoot(q, { taser: true });
      else b.lookAt(q.mv.x, q.mv.y + 1.1, q.mv.z);
      if (d > 4.5) b.go(q.mv.x - a.mv.x, q.mv.z - a.mv.z);
      yield;
      continue;
    }
    if (b.vis && d < 2.4 && dy < 1.6) {
      b.melee(q);
      b.go(q.mv.x - a.mv.x, q.mv.z - a.mv.z, true);
      yield;
      continue;
    }
    if (a.mv.tn) {
      yield* jagaNere(b, q);
      continue;
    }
    if (tak) {
      yield* jagaTak(b, q);
      continue;
    }
    if (annan(b)) {
      yield* efter(b);
      continue;
    }
    const lead = Math.min(1.2, d * 0.05);
    yield* b.walk(b.fx + (b.vis ? q.mv.vx * lead : 0), b.fz + (b.vis ? q.mv.vz * lead : 0), 1.2, { run: true, t: 1.1, stop: () => b.vis && b.dist(q.mv.x, q.mv.z) < 8 && zap });
  }
  return true;
}
function* breach(b, x, z, r, stop) {
  const { w: w2, a } = b, end = w2.t + 90;
  let p = null, i = 0, stuck = 0, cx = a.mv.x, cz = a.mv.z, ck = w2.t + 1;
  while (w2.t < end && a.st === OK && !stop()) {
    yield* b.beat();
    if (a.car) {
      yield* b.alight();
      continue;
    }
    if (b.dist(x, z) < r) return true;
    if (!p || i >= p.length) {
      p = w2.grid.path(a.mv.x, a.mv.z, x, z, 14e3, 2, true, true);
      i = 0;
      if (!p) return false;
      yield;
      if (!p.length) return false;
    }
    const q = p[i], dx = q[0] - a.mv.x, dz = q[1] - a.mv.z, d = Math.hypot(dx, dz);
    if (d < 0.5) {
      i++;
      continue;
    }
    let own3 = 0, hx = 0, hz = 0, hy = 0;
    for (const h of [0.95, 1.6]) {
      const s = w2.col.raycast(a.mv.x, a.mv.y + h, a.mv.z, dx / d, 0, dz / d, Math.min(1.35, d + 0.35), F_MOVE);
      if (s?.shape && s.shape.own > 0 && s.shape.own < 1e6 && !w2.cars.has(s.shape.own)) {
        own3 = s.shape.own;
        hx = s.x + dx / d * 0.1;
        hz = s.z + dz / d * 0.1;
        hy = s.y;
        break;
      }
    }
    if (own3) {
      const r4 = yield* slaSig(b, own3, hx, hy, hz, stop);
      if (!r4) {
        if (stop() || b.mem.ram === w2.t) return false;
        stuck += 2;
      }
      p = null;
      continue;
    }
    b.go(dx, dz, d > 4);
    b.doors(dx, dz);
    if (w2.t > ck) {
      ck = w2.t + 1;
      if (dist2(a.mv.x, a.mv.z, cx, cz) < 0.4) {
        p = null;
        b.i.b |= 1;
        if (++stuck > 6) return false;
      }
      cx = a.mv.x;
      cz = a.mv.z;
    }
    yield;
  }
  return b.dist(x, z) < r;
}
var holds = (d) => (d.pl ? d.pl.some((p) => p) : false) || (d.s ? d.s.some((s) => s && HOT.has(s.k)) : false) || !!DEPLOY[d.k].hot && d.k !== "planter";
var HOT = /* @__PURE__ */ new Set(["bud", "weed", "pack", "moon", "jewel", "gold", "stolen", "dirty", "gpu", "pistol", "smg", "shotgun", "rifle", "hunter", "revolver", "charge", "drill"]);
function* raid(b, id) {
  const { w: w2, a } = b;
  const B2 = () => w2.bases.find((q2) => q2.id === id && q2.state === "raid");
  let q = B2();
  if (!q) return false;
  const off = () => !B2();
  const R3 = onRoad(w2.m, q.x, q.z), an = Math.atan2(R3.x - q.x, R3.z - q.z);
  if (b.dist(q.x, q.z) > q.r + 26 && !(yield* b.travel(q.x + Math.sin(an) * (q.r + 9), q.z + Math.cos(an) * (q.r + 9), 4, { fast: true, siren: true, stop: off }))) {
    if (off()) return false;
  }
  b.say("Polis! Vi g\xE5r in!", 60, "cop");
  const no = /* @__PURE__ */ new Set();
  for (let n3 = 0; n3 < 40; n3++) {
    q = B2();
    if (!q) return true;
    if (seizeCap(q) - q.seized <= 0) return true;
    if (seizeKvar(w2, a, q) <= 0) {
      b.say("Jag h\xE5ller vakt. Ta resten du!", 90, "cop");
      yield* b.idle(2);
      continue;
    }
    let o2 = null, bs = 1e9;
    for (const d of w2.deps.values()) {
      if (d.team !== CRIME || no.has(d.id) || dist2(d.x, d.z, q.x, q.z) > q.r + 6 || !holds(d) || taken3(b, "z" + d.id)) continue;
      const s = b.dist(d.x, d.z) + Math.abs(d.y - a.mv.y - 0.5) * 2.5 + (DEPLOY[d.k].at === "ceil" ? 6 : 0);
      if (s < bs) {
        bs = s;
        o2 = d;
      }
    }
    if (!o2) break;
    b.claim("z" + o2.id, 40);
    const f = DEPLOY[o2.k], y = f.at === "ceil" ? o2.y - 0.1 : o2.y + Math.min(1.1, f.h * 0.6);
    if (!(yield* uppe(b) || hogt(w2, o2.x, y, o2.z) ? till(b, o2.x, y, o2.z, 1.9, { own: o2.id, bryt: true, stop: off }) : breach(b, o2.x, o2.z, 2.2, off))) {
      b.drop("z" + o2.id);
      if (off() || b.mem.ram === w2.t) return true;
      no.add(o2.id);
      continue;
    }
    if (!w2.deps.has(o2.id)) continue;
    if (!(yield* b.act("seize", o2.id, () => b.lookAt(o2.x, y, o2.z)))) {
      no.add(o2.id);
      if (!(yield* b.use("seize", o2.id, o2.x, y, o2.z, 2.2, { own: o2.id, t: 9 })) && off()) return true;
      else if (w2.deps.has(o2.id) && !holds(o2)) no.add(o2.id);
    }
    b.drop("z" + o2.id);
  }
  yield* letaLucka(b, id);
  return true;
}
function* letaLucka(b, id) {
  const { w: w2 } = b, q = w2.bases.find((r) => r.id === id && r.state === "raid");
  if (!q) return false;
  const T2 = [...w2.deps.values()].find((d) => d.k === "tunnel" && d.team === CRIME && !d.v && dist2(d.x, d.z, q.x, q.z) < q.r + 6 && !b.shunned("lucka" + d.id) && !taken3(b, "lucka" + d.id));
  if (!T2) return false;
  b.shun("lucka" + T2.id, 400);
  b.claim("lucka" + T2.id, 40);
  if (!T2.hitt) {
    if ([...w2.deps.values()].some((d) => d.k === "rug" && dist2(d.x, d.z, T2.x, T2.z) < 1.4) && !w2.rng.chance(0.35)) return false;
    if (!(yield* b.use("sok", T2.id, T2.x, T2.y + 0.1, T2.z, 2.1, { own: T2.id, t: 14, breach: true }))) return false;
  }
  if (!b.n("ram")) return true;
  const e = w2.t + 2;
  while (!b.hold("ram") && w2.t < e) yield;
  return yield* b.use("riv", T2.id, T2.x, T2.y + 0.1, T2.z, 2.1, { own: T2.id, t: 10 });
}
function* deliver(b) {
  const { w: w2 } = b, h = w2.m.hq.evidence;
  b.say(`Jag k\xF6r in beslagen: ${b.n("evid")} po\xE4ng`, 60, "cop");
  if (!(yield* b.travel(h.x, h.z, 2.6, { fast: true, siren: true }))) return false;
  return yield* b.act("evid", 0, () => b.lookAt(h.x, h.y + 1, h.z));
}
function* investigate(b, q) {
  const { w: w2, a } = b, k = b.mind.known.has(q.id) ? 0 : Math.max(0, 1 - q.ev / 60), x = q.x + q.ox * k, z = q.z + q.oz * k;
  b.claim("i" + q.id, 120);
  b.say(`Spanar mot ett hus i ${w2.place(q.x, q.z)}`, 90, "cop");
  if (flygklar(b) && !b.shunned("flyg")) {
    b.shun("flyg", 40);
    yield* spanaFran(b, x, z, { bas: q, r: q.r + 6 + 14 * k });
    b.pr = 48;
    if (!w2.bases.includes(q) || q.state !== "none" || q.ev >= 60) {
      b.drop("i" + q.id);
      b.mind.tips.set("i" + q.id, w2.t);
      return true;
    }
  }
  if (!(yield* b.travel(x + 8, z + 8, 9))) return false;
  const e = w2.t + 42;
  let an = Math.atan2(a.mv.x - q.x, a.mv.z - q.z), far = 0;
  while (w2.t < e && w2.bases.includes(q) && q.state === "none" && q.imm < w2.t) {
    an += 0.75;
    const r = q.r + 7 + far + Math.sin(an * 2) * 3;
    const p = w2.grid.spot(q.x + Math.sin(an) * r, q.z + Math.cos(an) * r, 3);
    if (p && !(yield* b.walk(p[0], p[1], 1.5, { run: false, t: 9, tick: () => {
      if (w2.tick % 60 < 24) b.lookAt(q.x, q.y + 1.5, q.z, 5);
    } }))) far = Math.min(16, far + 4);
    yield* b.wait(1.4, () => b.lookAt(q.x, q.y + 1.3, q.z));
    if (q.hot <= 0 && w2.t > e - 45) {
      b.shun("i" + q.id, 300);
      break;
    }
  }
  b.drop("i" + q.id);
  b.mind.tips.set("i" + q.id, w2.t);
  b.shun("i" + q.id, q.state === "none" ? 80 : 5);
  return true;
}
function* respond(b, p, siren) {
  const { w: w2 } = b;
  b.say(`Jag \xE5ker till ${w2.place(p.x, p.z)}`, 40, "cop");
  const s = w2.grid.spot(p.x, p.z, 7);
  if (!(yield* b.travel(s?.[0] ?? p.x, s?.[1] ?? p.z, Math.max(4, p.r * 0.25), { fast: true, siren }))) return false;
  const n3 = p.r > 15 ? 4 : 2;
  for (let i = 0; i < n3; i++) {
    yield* b.idle(2.2);
    const an = b.rnd(0, 6.28), r = Math.max(6, p.r * b.rnd(0.3, 0.9)), q = w2.grid.spot(p.x + Math.cos(an) * r, p.z + Math.sin(an) * r, 4);
    if (q) yield* b.walk(q[0], q[1], 1.5, { t: 12, run: false });
  }
  return true;
}
function* lagaLarm(b, L) {
  const n3 = "larm" + L.shell;
  b.claim(n3, 120);
  b.say(`Jag kl\xE4ttrar upp och lagar larmet: ${L.namn}.`, 60, "cop");
  const ok = yield* b.use("laga", L.shell, L.x, L.y + 0.85, L.z, 2);
  b.drop(n3);
  b.shun(n3, ok ? 20 : 150);
  return ok;
}
var ledig = (w2, c) => w2.players(COP).every((p) => p.bot || p.st !== OK || c.t < 130 && dist2(p.mv.x, p.mv.z, c.x, c.z) > 45);
function* job(b, id) {
  const { w: w2 } = b, c = w2.calls.find((q) => q.id === id);
  if (!c) return false;
  b.claim("job" + id, 90);
  const s = w2.grid.spot(c.x, c.z, 4);
  if (!(yield* b.travel(s?.[0] ?? c.x, s?.[1] ?? c.z, 2.6))) {
    b.shun("job" + id, 200);
    return false;
  }
  const ok = yield* b.act("job", id, () => b.lookAt(c.x, c.y + 1.2, c.z));
  if (!ok) b.shun("job" + id, 60);
  return ok;
}
function* patrol(b) {
  const { w: w2, a } = b, M = b.mind, r = w2.rng;
  const talk = [...w2.actors.values()].filter((q) => (q.kind === "ped" || q.kind === "buyer") && !FOLK.has(q.key) && !q.gone && q.st === OK && q.npc && q.npc.talk < w2.t && b.dist(q.mv.x, q.mv.z) < 24)[0];
  if (talk && r.chance(0.55) && !a.car) {
    if (yield* b.use("ask", talk.id, talk.mv.x, talk.mv.y + 1.3, talk.mv.z, 2.3, { t: 12 })) return true;
  }
  const roll = r.next();
  let x, z, rad2 = 5;
  if (roll < 0.4) {
    const n3 = r.pick(w2.m.nav.filter((q) => inCity2(q.x, q.z)));
    x = n3.x;
    z = n3.z;
    rad2 = 9;
  } else if (roll < 0.65) {
    const v = r.pick(w2.m.villages);
    x = v.buyer.x;
    z = v.buyer.z;
  } else {
    const l = w2.m.clearings.map((c, i) => ({ c, i })).filter((q2) => (M.been.get(q2.i) ?? -1e9) < w2.t - 420);
    const q = l.length ? r.pick(l) : null;
    if (!q) return false;
    M.been.set(q.i, w2.t);
    x = q.c.x;
    z = q.c.z;
    rad2 = 16;
  }
  const s = w2.grid.spot(x, z, 6);
  if (!(yield* b.travel(s?.[0] ?? x, s?.[1] ?? z, rad2))) return false;
  yield* b.idle(r.range(2, 5));
  return true;
}
var price = (k) => ARMORY.findIndex((q) => q[0] === k);
function wish(b) {
  const { w: w2, a } = b, o2 = [];
  let m = w2.budget - (human(w2) ? 900 : 0);
  const want = (k, ok) => {
    const p = ARMORY[price(k)][2];
    if (ok && m >= p) {
      m -= p;
      o2.push(k);
    }
  };
  const soon = w2.bases.some((q) => q.ev > 30 || q.state !== "none");
  const v = a.inv[S_VEST];
  want("a9", b.n("a9") < 30);
  want("bandage", b.n("bandage") < 2);
  want("atz", b.n("atz") < 3);
  want("ram", soon && !w2.players(COP).some((q) => count(q.inv, "ram")));
  want("drone", m >= 1150 && w2.bases.some((q) => q.state === "none" && (q.ev >= 8 || b.mind.known.has(q.id))) && w2.t - (b.mind.tips.get("drone") ?? -999) > 420 && ![...w2.dron.values()].some((d) => d.team === COP) && !w2.players(COP).some((q) => count(q.inv, "drone")));
  want("vest2", !v || (v.d ?? 0) < 45);
  want("medkit", !b.n("medkit") && m > 500);
  want("smg", m > 2100 && !b.n("smg") && !b.n("rifle"));
  want("rifle", m > 4200 && !b.n("rifle"));
  if (o2.includes("rifle")) o2.push("a556", "a556");
  return o2;
}
function* equip(b) {
  const { w: w2, a } = b, h = w2.m.hq.armory, s = b.stand(h.x, h.y + 1, h.z, 3.4) ?? [h.x, h.z];
  if (!(yield* b.travel(s[0], s[1], 1.6))) return false;
  for (const k of wish(b)) {
    command(w2, a, "arm", [price(k)]);
    if (k === "drone") b.mind.tips.set("drone", w2.t);
    yield* b.wait(0.35, () => b.lookAt(h.x, h.y + 1.2, h.z));
  }
  b.dress();
  return true;
}
function copPlan(b, min2) {
  const { w: w2, a } = b, t = w2.t, M = b.mind;
  const mk4 = (n3, pr, g, hold = pr) => ({ n: n3, pr, g, hold });
  const danger = b.vis || t - b.seen < 4 && b.foe !== 0;
  if (min2 < 88 && danger) {
    const q = b.target();
    if (q && (q.st === OK || q.st === DOWN && !taken3(b, "cuff" + q.id))) return mk4("jagar", 88, () => chase(b));
  }
  if (min2 < 84) {
    for (const q of w2.players(COP)) if (q !== a && q.st === DOWN && b.dist(q.mv.x, q.mv.z) < 70 && !taken3(b, "up" + q.id)) return mk4("hj\xE4lper", 84, () => revive(b, q));
  }
  if (min2 < 78 && !danger && a.hp < 55 && b.n("bandage") + b.n("medkit") > 0) return mk4("l\xE4gger om", 78, () => b.heal(80));
  const evid = b.n("evid"), R3 = w2.bases.find((q) => q.state === "raid"), H4 = w2.m.hq.evidence;
  if (!evid) b.mem.evT = t;
  const lamna = evid > 2 || evid > 0 && (t - (b.mem.evT ?? t) > 150 || b.dist(H4.x, H4.z) < 70);
  if (min2 < 77) {
    const bag = [...w2.conts.values()].find((c) => c.k === "bag" && c.ev && nItems(c.s) > 0 && b.dist(c.x, c.z) < 60 && !b.shunned("b" + c.id) && !taken3(b, "b" + c.id));
    if (bag) {
      b.claim("b" + bag.id, 20);
      b.shun("b" + bag.id, 20);
      return mk4("tar beslaget", 77, () => rummage(b, bag));
    }
  }
  if (min2 < 75 && R3 && R3.t > 110 && t - (b.mem.ram ?? -99) < 40 && !taken3(b, "murbr\xE4cka") && wish(b).includes("ram")) return mk4("h\xE4mtar murbr\xE4ckan", 75, function* () {
    b.claim("murbr\xE4cka", 90);
    const ok = yield* equip(b);
    b.drop("murbr\xE4cka");
    b.mem.ram = -99;
    if (ok) b.bad.delete("raid" + R3.id);
    return ok;
  });
  if (min2 < 76 && lamna && (!R3 || evid >= seizeCap(R3) * 0.6 || R3.t < 30)) return mk4("l\xE4mnar beslag", 76, () => deliver(b));
  if (min2 < 75 && R3 && R3.t > 40 && !b.shunned("vakt" + R3.id) && !taken3(b, "vakt" + R3.id) && !b.n("ram") && w2.players(COP).some((q) => q !== a && q.st === OK && (q.bot || dist2(q.mv.x, q.mv.z, R3.x, R3.z) < R3.r + 40))) {
    const d = utgang(b, R3.x, R3.z, R3.r);
    if (d) return mk4("vaktar tunneln", 75, function* () {
      b.claim("vakt" + R3.id, 90);
      b.shun("vakt" + R3.id, 120);
      return yield* vakta(b, d, () => R3.state !== "raid" || b.vis);
    });
  }
  if (min2 < 75 && R3 && !b.shunned("raid" + R3.id)) return mk4("razzia", 75, function* () {
    const ok = yield* raid(b, R3.id);
    if (ok) b.shun("raid" + R3.id, 25);
    return ok;
  });
  const wt = w2.bases.find((q) => q.state === "wait");
  if (min2 < 73 && wt && b.dist(wt.x, wt.z) > wt.r + 40) {
    if (!b.n("ram") && w2.budget >= 400 && b.dist(w2.m.hq.armory.x, w2.m.hq.armory.z) < 70 && wish(b).includes("ram")) return mk4("h\xE4mtar murbr\xE4ckan", 73, () => equip(b));
    return mk4("samling", 72, function* () {
      yield* b.travel(wt.x, wt.z, wt.r + 24, { fast: true, siren: true, stop: () => wt.state === "raid" && b.dist(wt.x, wt.z) < wt.r + 30 });
      while (wt.state === "wait") yield* b.idle(1);
      return true;
    });
  }
  if (min2 < 71 && !R3 && !wt) {
    const q = w2.bases.find((r) => r.state === "ready");
    if (q && !w2.players(COP).some((p) => count(p.inv, "ram")) && wish(b).includes("ram")) {
      if (!taken3(b, "murbr\xE4cka")) return mk4("h\xE4mtar murbr\xE4ckan", 71, function* () {
        b.claim("murbr\xE4cka", 90);
        const ok = yield* equip(b);
        b.drop("murbr\xE4cka");
        return ok;
      });
    } else if (q) {
      const k = "warr" + q.id;
      if (!b.bad.has(k)) b.bad.set(k, t + (human(w2) ? 45 : 6 - b.skill * 2));
      if (!b.shunned(k)) {
        requestWarrant(w2, a, q.id);
        b.bad.delete(k);
      } else if (human(w2)) b.say("Bevisen r\xE4cker! Beg\xE4r husrannsakan vid tavlan eller p\xE5 kartan.", 60, "cop");
    }
  }
  if (min2 < 67 && !R3 && !wt && !danger) {
    const q = kundMedPase(b);
    if (q) return mk4("stoppar en kund", 67, () => stoppaKund(b, q));
  }
  if (min2 < 66) {
    let o2 = null, bs = 1e9;
    for (const p of w2.pings) {
      if (p.tm !== COP || p.k === "tip" && w2.larm.some((q) => q.till > t && dist2(q.x, q.z, p.x, p.z) < 2) || p.k !== "alarm" && p.k !== "tip" && !(p.k === "enemy" && w2.actors.get(p.a)?.dr)) continue;
      const age = t - p.t, key = `p${Math.round(p.x / 12)},${Math.round(p.z / 12)}`;
      if (age > (p.k === "alarm" ? 70 : 55) || age < [7, 4, 1.5][b.skill] || b.shunned(key) || taken3(b, key) && (p.k === "tip" || b.dist(p.x, p.z) > 90)) continue;
      const s = b.dist(p.x, p.z) + age * 3 - (p.k === "alarm" ? 130 : 0);
      if (s < bs) {
        bs = s;
        o2 = p;
      }
    }
    if (o2) {
      const p = o2, key = `p${Math.round(p.x / 12)},${Math.round(p.z / 12)}`;
      const pr = p.k === "alarm" ? 66 : 60;
      if (pr > min2) return mk4("utryckning", pr, function* () {
        b.claim(key, 80);
        const ok = yield* respond(b, p, p.k === "alarm");
        b.shun(key, 90);
        return ok;
      });
    }
  }
  if (min2 < 59 && !danger) {
    const m = human(w2), L = w2.larm.find((q) => q.sagt && q.till > t + 15 && t > q.anar + (m ? 45 : 3) && !b.shunned("larm" + q.shell) && !taken3(b, "larm" + q.shell) && !w2.players(COP).some((p) => !p.bot && p.st === OK && dist2(p.mv.x, p.mv.z, q.x, q.z) < 45));
    if (L) return mk4("lagar larmet", 59, () => lagaLarm(b, L));
  }
  if (min2 < 62 && !danger) {
    const d = dronMal(b);
    if (d) return mk4("skjuter p\xE5 dr\xF6naren", 62, () => skjutNer(b, d));
  }
  if (min2 < 58 && b.skill > 0 && b.foe && t - b.seen > 4 && t - b.seen < 30 && flygklar(b) && !b.shunned("flyg") && (b.target()?.wanted ?? 0) > 0 && b.dist(b.fx, b.fz) < 120) return mk4("letar fr\xE5n luften", 58, function* () {
    b.shun("flyg", 60);
    return yield* sokUppifran(b, b.fx, b.fz);
  }, 70);
  if (min2 < 56) {
    const l = w2.calls.filter((c) => !b.shunned("job" + c.id) && !taken3(b, "job" + c.id) && b.dist(c.x, c.z) / 7 < c.t && ledig(w2, c)).sort((p, q) => b.dist(p.x, p.z) - b.dist(q.x, q.z))[0];
    if (l) return mk4("utryckning", 56, () => job(b, l.id));
  }
  if (min2 < 53 && t > (b.mem.eq ?? 25)) {
    const n3 = wish(b), far = b.dist(w2.m.hq.armory.x, w2.m.hq.armory.z);
    if (n3.length && (far < 60 || n3.length > 2 || n3.includes("ram"))) {
      b.mem.eq = t + 60;
      return mk4("utrustar", 53, () => equip(b));
    }
    b.mem.eq = t + 8;
  }
  const luft = flygklar(b) && !b.shunned("flyg"), kollega = !luft && w2.players(COP).some((q) => q !== a && q.bot && q.st === OK && (q.ai?.pr ?? 99) < 48 && flygklar(q.ai));
  if (min2 < 48 && !kollega) {
    const l = w2.bases.filter((q) => (q.ev >= 8 || M.known.has(q.id)) && q.state === "none" && q.imm < t && t - (M.tips.get("i" + q.id) ?? -999) > [230, 170, 110][b.skill] && !b.shunned("i" + q.id) && !taken3(b, "i" + q.id)).sort((p, q) => q.ev - p.ev)[0];
    if (l) return mk4("spanar", 48, () => investigate(b, l), luft ? 66 : 48);
    const d = min2 < 46 ? tappad(b) : null;
    if (d) return mk4("h\xE4mtar dr\xF6naren", 46, function* () {
      b.shun("dron" + d.id, 90);
      return (yield* b.travel(d.x, d.z, 6)) && (yield* b.use("dron", d.id, d.x, d.y, d.z, 2, { t: 20 }));
    });
  }
  if (min2 < 20) return mk4("patrull", 20, () => patrol(b));
  return null;
}

// src/shared/sim/bot.ts
var LUGN = [8, 20];
function brain(w2, a) {
  let b = a.ai;
  if (!(b instanceof Bot) || b.w !== w2 || b.a !== a) {
    b = new Bot(w2, a);
    a.ai = b;
  }
  if (!w2.onChat) w2.onChat = (p, txt) => hear(w2, p, txt);
  return b;
}
function stepBot(w2, a, dt) {
  void dt;
  const b = brain(w2, a);
  b.begin();
  if (a.st !== OK) {
    if (b.task) b.quit();
    b.foe = 0;
    b.vis = false;
    return b.end();
  }
  if (w2.match.over || a.stun > 0) return b.end();
  const crime = a.team === CRIME;
  if (a.mv.lad >= LINA) return b.end();
  if (b.steg && w2.tick - b.steg.t > 1) {
    if (a.mv.lad > 0) {
      if (b.steg.ner) b.i.b |= B_CROUCH;
      else b.go(b.steg.x, b.steg.z);
      return b.end();
    }
    b.steg = null;
    a.kl = false;
  }
  if ((w2.tick + a.id) % 6 === 0) {
    if (crime) crimeScan(b);
    else copScan(b);
    if (crime && a.mask && b.name !== "r\xE5nar" && !b.vis && w2.t - (b.mem.masked ?? -99) > 6) b.mask(false);
  }
  if (!b.task || (w2.tick + a.id) % 9 === 0) {
    const lugn = w2.t < b.rest ? 64 : 0, min2 = Math.max(lugn, b.task ? b.pr + 1 : 0);
    let n3 = null;
    if (b.order && min2 < 81) n3 = follow2(b);
    n3 ??= (crime ? crimePlan : copPlan)(b, min2);
    if (n3 && n3.pr >= min2 && (!b.task || n3.n !== b.name)) {
      if (n3.pr <= 88 || n3.n !== b.name) b.start(n3.n, n3.pr, n3.g(), Math.max(n3.pr, n3.hold ?? 0));
    }
    if (!b.task && lugn) b.start("tar en paus", 1, b.idle(b.rest - w2.t));
  }
  if (b.task) {
    try {
      const r = b.task.next();
      if (r.done) {
        b.trace(`${r.value ? "\u2713" : "\u2717"} ${b.name} (${(w2.t - b.since).toFixed(0)} s)`);
        const f = r.value ? 0 : 1;
        if (b.skill < 1 && b.pr > 1 && b.pr < 64 && w2.t - b.since > 6) b.rest = w2.t + b.rnd(LUGN[0], LUGN[1]);
        b.task = null;
        b.pr = 0;
        if (f && w2.t - b.since < 0.5) b.start("v\xE4ntar", 1, b.idle(0.8));
        else b.name = "";
      }
    } catch (e) {
      b.trace("FEL " + String(e?.stack ?? e));
      if (w2.botLog) throw e;
      b.quit();
    }
  }
  return b.end();
}
var WORDS = [[/\b(avbryt|glöm|fortsätt|sluta|fri|som du vill)\b/, "cancel"], [/\b(gräv|gräva|tunnel|tunneln|dig)\b/, "dig"], [/\b(följ|följ med|häng på|kom med|follow)\b/, "follow"], [/\b(kom|hit|hjälp|help|backup|förstärkning)\b/, "come"], [/\b(stanna|vänta|vakta|håll|stay)\b/, "stay"], [/\b(råna|rån|rob)\b/, "rob"], [/\b(trä|virke|ved|wood)\b/, "wood"], [/\b(sten|stone)\b/, "stone"], [/\b(metall|malm|skrot|metal)\b/, "metal"], [/\b(bygg|hus|build)\b/, "build"], [/\b(odla|odlingen|farm|skörda|plantera)\b/, "farm"], [/\b(sälj|sell)\b/, "sell"], [/\b(tvätta|extrahera|lämna|wash)\b/, "wash"], [/\b(leta|loota|plocka|loot)\b/, "loot"], [/\b(razzia|storma|slå till|raid)\b/, "raid"], [/\b(patrullera|patrull|patrol)\b/, "patrol"], [/\b(spana|kolla|undersök)\b/, "look"]];
var PLACES = [[/närlivs|affär/, "narlivs"], [/mack|bensin/, "mack"], [/guld|smycke/, "guld"], [/bank/, "bank"], [/klubb/, "klubb"], [/lager/, "lager"]];
function hear(w2, p, txt) {
  const s = " " + txt.toLowerCase() + " ", k = WORDS.find(([r]) => new RegExp(r.source.replace(/\\b/g, "(?:^|[^a-z\xE5\xE4\xF6]|$)")).test(s))?.[1];
  if (!k) return;
  const all = /\b(alla|allihop|ni|all)\b/.test(s);
  const l = w2.players(p.team).filter((q) => q.bot && q.st === OK).sort((q, r) => dist2(q.mv.x, q.mv.z, p.mv.x, p.mv.z) - dist2(r.mv.x, r.mv.z, p.mv.x, p.mv.z));
  const named = l.filter((q) => q.name.toLowerCase().split(/[\s.*]+/).some((n3) => n3.length > 2 && s.includes(n3)));
  command2(w2, p, k, named.length ? named : all ? l : l.slice(0, 1), PLACES.find(([r]) => r.test(s))?.[1]);
}
var YES = { cancel: "Okej, jag k\xF6r mitt eget.", follow: "Jag \xE4r rakt bakom dig.", come: "Kommer!", stay: "Jag h\xE5ller platsen.", rob: "D\xE5 k\xF6r vi.", wood: "Jag hugger virke.", stone: "Jag bryter sten.", metal: "Jag letar metall.", build: "Jag bygger ett hus.", dig: "Jag gr\xE4ver fr\xE5n andra h\xE5llet.", farm: "Jag tar hand om odlingen.", sell: "Jag s\xE4ljer det jag har.", wash: "Jag tv\xE4ttar pengarna.", loot: "Jag letar grejer.", raid: "Uppfattat, vi g\xE5r in.", patrol: "Jag patrullerar.", look: "Jag kollar upp det." };
function command2(w2, p, k, l, arg2) {
  const crimeOnly = ["rob", "build", "farm", "sell", "wash", "dig"], copOnly = ["raid", "patrol", "look"];
  if (p.team === COP && crimeOnly.includes(k) || p.team === CRIME && copOnly.includes(k)) return;
  const g = [...w2.pings].reverse().find((q) => q.k === "mate" && q.a === p.id && w2.t - q.t < 20);
  for (const q of l) {
    const b = brain(w2, q);
    if (b.task && b.pr < 84) b.quit();
    if (k === "cancel") b.order = null;
    else b.order = { k, by: p.id, x: g?.x ?? p.mv.x, z: g?.z ?? p.mv.z, t: w2.t, arg: arg2 };
    w2.team(p.team, YES[k] ?? "Okej.", "info", q.name);
  }
}
function follow2(b) {
  const { w: w2, a } = b, o2 = b.order, p = w2.actors.get(o2.by);
  const mk4 = (n3, g) => ({ n: "order: " + n3, pr: 80, g });
  if (!p || w2.t - o2.t > 900) {
    b.order = null;
    return null;
  }
  const once = (g) => function* () {
    const r = yield* g();
    if (b.order === o2) b.order = null;
    return r;
  };
  switch (o2.k) {
    case "follow":
      return mk4("f\xF6ljer", function* () {
        while (b.order === o2 && w2.actors.has(o2.by)) {
          const d = b.dist(p.mv.x, p.mv.z);
          if (p.st === DOWN) return true;
          if ((a.mv.tn || p.mv.tn && d < 60) && !p.car) {
            if (a.car) yield* b.alight();
            else if (!(yield* foljNere(b, p))) yield* b.wait(0.5);
            yield;
            continue;
          }
          if (p.car && !a.car) {
            const c = w2.cars.get(p.car);
            if (c && d < 12 && c.seats.includes(0)) {
              const s = c.seats.indexOf(0);
              if (Math.hypot(c.vx, c.vz) < 2 && (yield* b.board(c, s))) continue;
            }
          }
          if (a.car && a.car === p.car) {
            yield;
            continue;
          }
          if (a.car && a.seat !== 0) {
            yield* b.alight();
            continue;
          }
          if (d > 110) {
            yield* b.travel(p.mv.x, p.mv.z, 7, { fast: true, stop: () => b.dist(p.mv.x, p.mv.z) < 12 });
            continue;
          }
          if (a.car) {
            yield* b.alight();
            continue;
          }
          if (!p.car && p.mv.lad > 0 && !p.mv.tn && d < 60) {
            b.lookAt(p.mv.x, p.mv.y + 1, p.mv.z, 4);
            yield;
            continue;
          }
          if (d < 90 && p.mv.gr && !p.car && !b.shunned("upp") && (paTaket(b) || ovan(plats3(w2, p.mv.x, p.mv.y, p.mv.z))) && (d > 4 || Math.abs(p.mv.y - a.mv.y) > 2)) {
            const X = p.mv.x, Y = p.mv.y, Z = p.mv.z;
            if (!(yield* till(b, X, Y + 1, Z, 3, { run: true, stop: () => b.order !== o2 || dist2(X, Z, p.mv.x, p.mv.z) > 7 || Math.abs(Y - p.mv.y) > 2.5 }))) b.shun("upp", 3);
            continue;
          }
          if (d < 12 && p.mv.gr && !p.car && !b.shunned("upp") && (uppe(b) ? d > 4 || Math.abs(p.mv.y - a.mv.y) > 2 : Math.abs(p.mv.y - a.mv.y) > 2 && hogt(w2, p.mv.x, p.mv.y + 1, p.mv.z))) {
            const X = p.mv.x, Y = p.mv.y, Z = p.mv.z;
            if (!(yield* till(b, X, Y + 1, Z, 2.6, { stop: () => b.order !== o2 || dist2(X, Z, p.mv.x, p.mv.z) > 5 || Math.abs(Y - p.mv.y) > 2.5 }))) b.shun("upp", 4);
            continue;
          }
          if (d > 4.5) {
            const x = p.mv.x, z = p.mv.z;
            yield* b.walk(x, z, 3.4, { t: 6, run: d > 9, stop: () => dist2(x, z, p.mv.x, p.mv.z) > 6 });
            continue;
          }
          b.look(p.yaw + Math.sin(w2.t * 0.6 + a.id) * 1.2, 0, 2.5);
          yield;
        }
        return true;
      });
    case "come":
      return mk4("kommer", once(function* () {
        const ok = ovan(plats3(w2, p.mv.x, p.mv.y, p.mv.z)) ? yield* till(b, p.mv.x, p.mv.y + 1, p.mv.z, 3, { run: true }) : yield* b.travel(o2.x, o2.z, 3, { fast: true });
        yield* b.idle(12);
        return ok;
      }));
    case "stay":
      return mk4("h\xE5ller platsen", function* () {
        if (b.dist(o2.x, o2.z) > 5) yield* b.travel(o2.x, o2.z, 2.5, { fast: true });
        while (b.order === o2) yield* b.idle(3);
        return true;
      });
    case "wood":
    case "stone":
    case "metal":
      return mk4("samlar", once(function* () {
        yield* harvest(b, o2.k, b.n(o2.k) + 700);
        if (dist2(p.mv.x, p.mv.z, a.mv.x, a.mv.z) < 260 && (yield* b.travel(p.mv.x, p.mv.z, 3))) {
          yield* b.wait(0.4, () => b.lookAt(p.mv.x, p.mv.y + 1.2, p.mv.z));
          for (let i = 0; i < a.inv.length; i++) if (a.inv[i]?.k === o2.k) {
            w2.dropBag([a.inv[i]], a.mv.x + (p.mv.x - a.mv.x) * 0.5, a.mv.y, a.mv.z + (p.mv.z - a.mv.z) * 0.5, a.team);
            a.inv[i] = null;
          }
          b.say("H\xE4r, ta det h\xE4r.", 5, "good");
        }
        return true;
      }));
    case "build":
      return mk4("bygger", once(function* () {
        if (!b.mind.site?.own) {
          const l = [...w2.m.clearings].sort((q, r) => dist2(q.x, q.z, o2.x, o2.z) - dist2(r.x, r.z, o2.x, o2.z));
          let s = null;
          for (const c of [[o2.x, o2.z], ...l.map((q) => [q.x, q.z])]) {
            for (const q of [0, 1, 2, 3]) {
              s = fitSite(w2, c[0], c[1], q);
              if (s) break;
            }
            if (s) break;
          }
          if (s) b.mind.site = s;
        } else site(b);
        b.mem.build = w2.t;
        yield* construct(b);
        return true;
      }));
    case "dig":
      return mk4("gr\xE4ver", once(function* () {
        const g = ofardig(b);
        if (!g) {
          b.say("S\xE4tt ut tv\xE5 tunnelluckor f\xF6rst, s\xE5 gr\xE4ver jag.", 5);
          return false;
        }
        if (!b.n("pick")) yield* craft(b, "pick");
        const ok = yield* grava(b, g);
        if (ok) yield* upp2(b, p.mv.x, p.mv.z);
        return ok;
      }));
    case "farm":
      return mk4("sk\xF6ter huset", once(function* () {
        const h = home(b);
        if (h) yield* b.travel(h.x, h.z + 6, 5);
        return true;
      }));
    case "sell":
      return mk4("s\xE4ljer", once(() => sell(b)));
    case "wash":
      return mk4("tv\xE4ttar", once(() => wash(b)));
    case "loot":
      return mk4("letar", once(() => scavenge(b, void 0, 5)));
    case "rob": {
      const s = w2.m.shells.filter((q) => o2.arg ? q.kind === o2.arg : ["narlivs", "mack", "guld", "bank", "klubb", "lager"].includes(q.kind)).sort((q, r) => dist2(q.x, q.z, o2.x, o2.z) - dist2(r.x, r.z, o2.x, o2.z))[0];
      if (!s) return null;
      return mk4("r\xE5nar", once(() => rob(b, s)));
    }
    case "raid": {
      const r = w2.bases.find((q2) => q2.state === "ready");
      if (r) requestWarrant(w2, a, r.id);
      const q = w2.bases.find((s) => s.state === "raid");
      if (q) return mk4("razzia", once(() => raid(b, q.id)));
      b.order = null;
      return null;
    }
    case "look":
      return mk4("kollar", once(function* () {
        if (flygklar(b)) {
          const q = w2.bases.filter((r) => dist2(r.x, r.z, o2.x, o2.z) < 60).sort((r, s) => dist2(r.x, r.z, o2.x, o2.z) - dist2(s.x, s.z, o2.x, o2.z))[0];
          if (yield* spanaFran(b, q?.x ?? o2.x, q?.z ?? o2.z, { bas: q, r: q ? q.r + 8 : 16, h: 19 })) return true;
        }
        const ok = yield* b.travel(o2.x, o2.z, 4, { fast: true });
        yield* b.idle(8);
        return ok;
      }));
    case "patrol":
      b.order = null;
      return null;
  }
  void fight;
  void chase;
  b.order = null;
  return null;
}

// src/shared/sim/signals.ts
var last = /* @__PURE__ */ new WeakMap();
function signals(w2, g) {
  const a = w2.actors.get(g.id ?? 0);
  const S3 = last.get(w2) ?? { gun: -99 };
  last.set(w2, S3);
  switch (g.e) {
    case "_gun": {
      const x = g.x, z = g.z, l = g.l;
      for (const b of w2.actors.values()) if (b.npc && !b.gone && b.st === OK && dist2(b.mv.x, b.mv.z, x, z) < Math.min(48, l * 0.5)) panic(w2, b, x, z);
      if (!a) break;
      if (a.team === CRIME) {
        w2.crime(a, 2, "skottlossning");
        if (w2.t - S3.gun > 22 && l > 60) {
          S3.gun = w2.t;
          const city = x > -131 && x < 131 && z > 6;
          if (city || w2.players(COP).some((c) => dist2(c.mv.x, c.mv.z, x, z) < 220)) {
            w2.team(COP, `Skottlossning vid ${w2.place(x, z)}`, "bad", "Sambandscentralen");
            w2.emit({ e: "ping", tm: COP, x: x + (w2.rng.next() - 0.5) * 24, y: a.mv.y, z: z + (w2.rng.next() - 0.5) * 24, k: "tip", r: 26 });
          }
        }
      }
      break;
    }
    case "_npchurt": {
      const v = w2.actors.get(g.v), by = w2.actors.get(g.by);
      if (!v?.npc || !by) break;
      if (v.kind === "guard") {
        if (by.team === CRIME) {
          v.npc.tgt = by.id;
          v.npc.mood = 2;
          v.npc.t = 9;
          v.npc.fx = by.mv.x;
          v.npc.fz = by.mv.z;
          v.sel = 0;
          if (v.npc.shell > 0) startAlarm(w2, v.npc.shell, by, "v\xE5ld");
        }
      } else panic(w2, v, by.mv.x, by.mv.z, 12);
      if (by.team === CRIME) w2.crime(by, 1, "misshandel");
      break;
    }
    case "_break": {
      if (a && a.team === CRIME) {
        startAlarm(w2, g.shell, a, "inbrott");
        w2.crime(a, 1, "inbrott");
      }
      break;
    }
    case "_boomcar": {
      const c = w2.cars.get(g.id);
      if (c) {
        for (const s of [...c.seats]) {
          const p = w2.actors.get(s);
          if (p) {
            w2.leaveCar(p);
            w2.hurt(p, 60, null, "boom", { raw: true });
          }
        }
        explode(w2, c.x, c.y + 0.6, c.z, null, 0.9);
        c.burn = -1;
        c.t = w2.t + 50;
        w2.mark("V", c.id);
      }
      break;
    }
    case "_boom": {
      const x = g.x, y = g.y, z = g.z;
      for (const p of w2.m.props) if (p.t === "atm" && !w2.atms.has(p.id) && Math.hypot(p.x - x, p.y - y + 0.6, p.z - z) < 2.8) {
        w2.atms.set(p.id, w2.t + 520);
        w2.mark("m", p.id);
        w2.dropBag([mk("dirty", w2.rng.int(5500, 8500))], p.x + Math.sin(p.r) * 1, p.y, p.z + Math.cos(p.r) * 1, 0);
        w2.team(COP, `Bankomat spr\xE4ngd vid ${w2.place(p.x, p.z)}`, "bad", "Larmcentralen");
        w2.emit({ e: "ping", tm: COP, x: p.x, y: p.y, z: p.z, k: "alarm" });
      }
      const c = w2.van.st === 1 ? w2.cars.get(w2.van.car) : null;
      if (c && dist2(c.x, c.z, x, z) < 5.5) openVan(w2);
      if (a && a.team === CRIME) w2.crime(a, 3, "spr\xE4ngning");
      break;
    }
    case "_van":
      openVan(w2);
      if (a) w2.crime(a, 4, "r\xE5n mot v\xE4rdetransport");
      break;
    case "_vanstop": {
      const c = w2.cars.get(g.id);
      if (!c) break;
      const near4 = w2.players(CRIME).filter((p) => p.st === OK && dist2(p.mv.x, p.mv.z, c.x, c.z) < 70).sort((p, q) => dist2(p.mv.x, p.mv.z, c.x, c.z) - dist2(q.mv.x, q.mv.z, c.x, c.z))[0] ?? null;
      const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), h = CARS.armored.hw + 0.7;
      for (const s of [-1, 1]) spawnGuard(w2, c.x - fz * h * s + fx, c.y + 0.1, c.z + fx * h * s + fz, near4);
      w2.team(COP, `V\xE4rdetransporten \xE4r stoppad vid ${w2.place(c.x, c.z)}!`, "bad", "Larmcentralen");
      w2.team(CRIME, "V\xE4rdetransporten har stannat. Bryt upp bakd\xF6rren!", "crime", "Kontakten");
      w2.emit({ e: "ping", tm: COP, x: c.x, y: c.y, z: c.z, k: "alarm" });
      c.t = w2.t;
      w2.mark("w", 0);
      break;
    }
    case "_vandone": {
      const c = w2.cars.get(g.id);
      if (c) w2.removeCar(c);
      w2.van = { car: 0, t: 420, st: 0 };
      w2.score(COP, 2, "V\xE4rdetransporten kom fram");
      w2.budget += 300;
      w2.mark("w", 0);
      break;
    }
    case "_driverout": {
      const c = w2.cars.get(g.id);
      if (c) spawnFlyer(w2, c.x - fwdZ(c.yaw) * -1.6, c.y + 0.1, c.z + fwdX(c.yaw) * -1.6, c.x, c.z);
      break;
    }
  }
}
function openVan(w2) {
  const c = w2.cars.get(w2.van.car);
  if (!c || w2.van.st !== 1) return;
  w2.van.st = 2;
  w2.van.t = 90;
  w2.mark("w", 0);
  const fx = fwdX(c.yaw), fz = fwdZ(c.yaw), l = CARS.armored.hl + 1.6;
  spawnTruckLoot(w2, c.x - fx * l, c.y + 0.3, c.z - fz * l);
  w2.snd("vault", c.x, c.y + 1, c.z, 60);
  w2.team(CRIME, "D\xF6rren \xE4r \xF6ppen! Ta pengarna!", "money", "Kontakten");
}

// src/shared/sim/world.ts
var DAY_LEN = 720;
var JAIL_T = 45;
var DOWN_T = 30;
var RESPAWN_T = 10;
var LIGGER2 = 150;
var UPP = B_JUMP | B_AIM | B_FIRE | B_RELOAD;
var NN = { x: 0, z: 0 };
var AWAY = 4;
var illegal = (k) => (ITEMS[k]?.hot ?? 0) > 0 || !!GUNS[k] || ITEMS[k]?.cat === "ammo" || ["mask", "pickset", "drill", "charge", "knife", "jam", "evid", "cuffs", "ram", "vest1", "vest2"].includes(k);
var World = class {
  m;
  sol;
  col;
  rng;
  t = 0;
  tick = 0;
  time = 0.09 * DAY_LEN;
  day = 1;
  hour = 8;
  rain = 0;
  rainW = 0;
  rainT = 150;
  wet = 0;
  cloud = 0.25;
  night = false;
  nid = 100;
  actors = /* @__PURE__ */ new Map();
  cars = /* @__PURE__ */ new Map();
  conts = /* @__PURE__ */ new Map();
  pieces = /* @__PURE__ */ new Map();
  deps = /* @__PURE__ */ new Map();
  shp = /* @__PURE__ */ new Map();
  thrown = [];
  fires = [];
  smokes = [];
  dron = /* @__PURE__ */ new Map();
  doors;
  panes;
  trees = /* @__PURE__ */ new Map();
  rocks = /* @__PURE__ */ new Map();
  scraps = /* @__PURE__ */ new Map();
  trans;
  heists;
  villages;
  bases = [];
  ext;
  calls = [];
  callT = 45;
  alarms = /* @__PURE__ */ new Map();
  larm = [];
  atms = /* @__PURE__ */ new Map();
  coins = 0;
  rate = 1e3;
  rateH = [];
  budget = 600;
  jam = [];
  van = { car: 0, t: 260, st: 0 };
  tipT = 0;
  baseDirty = false;
  stabDirty = false;
  match;
  ev = [];
  sig = [];
  auto = [];
  grid = new WalkGrid(this);
  evStock = 0;
  washRest = 0;
  sellRest = 0;
  /** kunderna vid säljluckorna */
  kund = nyKund();
  /** förgrodda frön som är kvar */
  groddar = 4;
  robbed = /* @__PURE__ */ new Map();
  told = /* @__PURE__ */ new Map();
  later = [];
  dirty = /* @__PURE__ */ new Set();
  feed = [];
  onCmd = null;
  /** Lösa saker som ligger omkull: nummer i kartans rekvisita → när de får resas igen. */
  valt = /* @__PURE__ */ new Map();
  /** Elnäten som finns just nu */
  nets = /* @__PURE__ */ new Map();
  /** Senaste markeringarna på kartan, så att även bottar kan höra dem. */
  pings = [];
  /** Bottarnas skicklighet: 0 lugn, 1 normal, 2 tuff. */
  skill = 1;
  onChat = null;
  /** felsökning av bottar */
  botLog = null;
  actorIn = null;
  constructor(o2 = {}) {
    this.m = getMap();
    this.sol = buildSolid(this.m);
    this.col = this.sol.col;
    this.rng = new Rng(o2.seed ?? 7);
    this.match = { mode: o2.mode ?? "match", days: o2.days ?? 3, target: o2.target ?? 150, pts: [0, 0, 0], over: 0, overT: 0, washed: 0, seized: 0, arrests: 0, started: 0 };
    this.doors = this.m.doors.map((d) => ({ open: false, lock: d.lock !== "none" && d.lock !== "staff", hp: d.look === "vault" ? 2e3 : d.look === "steel" || d.look === "bars" ? 500 : 160, t: 0, amt: 0 }));
    this.panes = new Float64Array(this.m.panes.length);
    this.larm = nyaLarm(this.m);
    this.heists = this.m.heists.map(() => ({ st: 0, cool: 0, amt: 0, by: 0 }));
    this.ext = this.m.extracts.map(() => ({ st: "idle", t: 0, by: 0, sum: 0 }));
    this.trans = new Transports(this.m, this.col);
    this.col.onLos = (i, c) => this.falla(i, c.vx, 0, c.vz, this.cars.get(c.id) ?? null);
    this.villages = this.m.villages.map((v) => ({
      rep: 0,
      dem: Object.fromEntries(Object.keys(DEMAND[v.key]).map((k) => [k, 1])),
      warn: 0,
      order: null,
      /* de första beställningarna kommer när man har hunnit bygga och så */
      orderT: 170 + this.rng.next() * 260,
      stock: {},
      sold: 0
    }));
    for (const c of this.m.cars) {
      const [x, z] = this.fitCar(c.k, c.x, c.z, c.yaw);
      this.addCar(c.k, x, z, c.yaw, c.c ?? carCol(c.k, this.rng), !!c.lock);
    }
    for (const l of this.m.loot) {
      const c = this.addCont("loot", l.x, l.y, l.z, l.r, 10, CIV);
      c.lk = l.k;
      c.t = 0;
      if (l.nb) c.nb = true;
      this.fillLoot(c);
    }
    for (let i = 0; i < 60; i++) this.stepRate();
    initNpcs(this);
  }
  id() {
    return this.nid++;
  }
  setNext(n3) {
    this.nid = Math.max(this.nid, n3);
  }
  // ---------- Händelser ----------
  emit(e) {
    (e.e[0] === "_" ? this.sig : this.ev).push(e);
    if (e.e === "ping" && e.tm) {
      this.pings.push({ tm: e.tm, k: String(e.k), x: e.x, y: e.y ?? 0, z: e.z, r: e.r ?? 0, t: this.t, a: e.a ?? 0 });
      if (this.pings.length > 24) this.pings.shift();
    }
  }
  toast(a, txt, tone = "info") {
    this.ev.push({ e: "msg", to: typeof a === "number" ? a : a.id, txt, tone });
  }
  sagt = /* @__PURE__ */ new Map();
  /** Ett lagmeddelande som inte upprepas inom gap sekunder. */
  saga(k, gap, tm, txt, tone = "info") {
    if ((this.sagt.get(k) ?? -1e9) > this.t - gap) return;
    this.sagt.set(k, this.t);
    this.team(tm, txt, tone);
  }
  team(tm, txt, tone = "info", from) {
    this.ev.push({ e: "msg", tm, txt, tone, from });
  }
  snd(k, x, y, z, r = 30, v = 1, not) {
    this.ev.push({ e: "snd", k, x, y, z, r, v, not });
  }
  fx(k, x, y, z, r = 70, q) {
    this.ev.push({ e: "fx", k, x, y, z, r, ...q });
  }
  mark(k, id) {
    this.dirty.add(k + id);
  }
  // ---------- Aktörer ----------
  addActor(kind, team, name, look, x, y, z, yaw) {
    const a = { id: this.id(), kind, team, name, look, bot: kind !== "pl", slot: 0, key: "", mv: newMove(x, y, z), yaw, pitch: 0, ay: yaw, ap: 0, b: 0, pb: 0, hp: 100, arm: 0, st: OK, stT: 0, stun: 0, flash: 0, bleed: 0, hurtT: 99, inv: Array.from({ length: INV }, () => null), sel: -1, cool: 0, rel: 0, spread: 0, swing: 0, swingK: "", draw: 0, ads: 0, q: [], seq: 0, idle: 0, hist: [], act: null, car: 0, seat: 0, wanted: 0, wantT: 0, seenT: 99, hunt: 0, mask: false, hands: false, cuffs: 0, craft: [], open: 0, bed: 0, stats: { down: 0, deaths: 0, arr: 0, earn: 0, seized: 0, built: 0, heist: 0 }, emote: 0, emT: 0, sits: null, maskT: -9, nyk: null, vard: [], lamp: false, lastHit: 0, lastHitT: -99, noise: 0, protect: 0, fx: 0, npc: null, ai: null, gone: false, speedM: 1, food: 0 };
    this.actors.set(a.id, a);
    this.mark("A", a.id);
    return a;
  }
  addPlayer(team, name, look, bot) {
    let slot = 0;
    const used = [...this.actors.values()].filter((a2) => a2.kind === "pl" && a2.team === team).map((a2) => a2.slot);
    while (used.includes(slot)) slot++;
    const s = (team === COP ? this.m.spawns.police : this.m.spawns.crime)[slot % 4];
    const a = this.addActor("pl", team, name, look ?? randomLook(this.rng.int(1, 1e6)), s.x, s.y, s.z, s.yaw);
    a.bot = bot;
    a.slot = slot;
    this.kit(a, true);
    return a;
  }
  removeActor(a) {
    if (a.dr) slappDron(this, a);
    if (a.car) this.leaveCar(a);
    this.actors.delete(a.id);
    this.mark("A", a.id);
  }
  /** Startutrustning vid första start och vid återkomst. */
  kit(a, first = false) {
    a.inv.fill(null);
    const I3 = a.inv;
    if (a.team === COP) {
      I3[0] = mk("pistol", 1, 15);
      I3[1] = mk("taser", 1, 1);
      I3[2] = mk("baton");
      I3[3] = mk("cuffs");
      I3[4] = mk("bandage", 2);
      I3[6] = mk("a9", 45);
      I3[7] = mk("atz", 4);
      I3[S_VEST] = mk("vest1", 1, 50);
      a.arm = 50;
      a.sel = 0;
      if (first) I3[8] = mk("energy", 1);
    } else {
      I3[0] = mk("rock");
      I3[1] = mk("plan");
      I3[2] = mk("bandage", 1);
      a.arm = 0;
      a.sel = 0;
      if (first) {
        I3[1] = mk("axe");
        I3[2] = mk("plan");
        I3[3] = mk("hammer");
        I3[4] = mk("knife");
        I3[5] = mk("bandage", 2);
        I3[6] = mk("wood", 500);
        I3[7] = mk("stone", 200);
        I3[8] = mk("metal", 150);
        I3[9] = mk("cloth", 60);
        I3[10] = mk("dirty", 2500);
        I3[11] = mk("seed", 4, void 0, "GSXHTX");
        I3[12] = mk("mask");
      }
    }
  }
  players(team) {
    const o2 = [];
    for (const a of this.actors.values()) if (a.kind === "pl" && (team === void 0 || a.team === team)) o2.push(a);
    return o2;
  }
  eye(a) {
    if (a.car) {
      const c = this.cars.get(a.car);
      if (c) {
        const p = seatPos(c, a.seat);
        p.y += 0.62;
        return p;
      }
    }
    return { x: a.mv.x, y: a.mv.y + eyeH(a.mv.cr, a.st === DOWN), z: a.mv.z };
  }
  smokeBetween(ax, ay, az, bx, by, bz) {
    for (const s of this.smokes) {
      if (s.t < 0.8) continue;
      const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1;
      const t = clamp(((s.x - ax) * dx + (s.y + 1.2 - ay) * dy + (s.z - az) * dz) / L, 0, 1);
      if (Math.hypot(ax + dx * t - s.x, ay + dy * t - s.y - 1.2, az + dz * t - s.z) < 3.4) return true;
    }
    return false;
  }
  /** Fri sikt från ögat till någon annans huvud eller mage. */
  sees(a, b, max = 150) {
    const e = this.eye(a), bx = b.mv.x, bz = b.mv.z;
    if (Math.abs(e.x - bx) > max || Math.abs(e.z - bz) > max) return false;
    const d = Math.hypot(e.x - bx, e.z - bz);
    if (d > max) return false;
    const ig = a.car || b.car;
    const h = bodyH(b.mv.cr, b.st === DOWN), y = b.car ? this.eye(b).y : b.mv.y + h - 0.15;
    if (this.smokes.length && this.smokeBetween(e.x, e.y, e.z, bx, y, bz)) return false;
    const vis = (Y) => this.col.los(e.x, e.y, e.z, bx, Y, bz, F_SIGHT, ig);
    return vis(y) || !b.car && vis(b.mv.y + h * 0.5);
  }
  /** Ser a åt det hållet? (synfält) */
  facing(a, x, z, cos = 0.4) {
    const dx = x - a.mv.x, dz = z - a.mv.z, l = Math.hypot(dx, dz) || 1;
    return (fwdX(a.yaw) * dx + fwdZ(a.yaw) * dz) / l > cos;
  }
  look(a) {
    return a.look ?? DEFAULT_LOOK;
  }
  // ---------- Bilar ----------
  /** Närmaste lediga plats för en parkerad bil, så att den inte står i en vägg eller på en bänk. */
  fitCar(k, x, z, yaw) {
    const d = CARS[k], cs = carCircles(k), fx = fwdX(yaw), fz = fwdZ(yaw), edge = Math.min(1.5, roadEdge(this.m, x, z));
    const free = (X, Z) => {
      const y = groundHeight(this.m, X, Z);
      if (y < 0 || roadEdge(this.m, X, Z) < edge || this.col.overlapBox(X, Z, y + 0.3, y + d.h * 0.9, d.hw + 0.3, d.hl + 0.35, yaw, F_MOVE)) return false;
      for (const c of this.cars.values()) if (dist2(c.x, c.z, X, Z) < 8) {
        for (const o2 of cs) for (const q of carCircles(c.k)) if (Math.hypot(X + fx * o2 - c.x - fwdX(c.yaw) * q, Z + fz * o2 - c.z - fwdZ(c.yaw) * q) < d.hw + CARS[c.k].hw + 0.35) return false;
      }
      return true;
    };
    if (free(x, z)) return [x, z];
    for (let r = 0.4; r < 9; r += 0.4) for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r;
      if (free(X, Z)) return [X, Z];
    }
    return [x, z];
  }
  addCar(k, x, z, yaw, col, lock = false, y) {
    const d = CARS[k];
    const c = { id: this.id(), k, col, x, y: y ?? this.col.ground(x, z, 0.4, 60).y, z, yaw, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, yr: 0, steer: 0, gr: true, hp: d.hp, seats: d.seats.map(() => 0), lock, siren: false, lights: false, team: d.cop ? COP : CIV, cont: 0, home: { x, z, yaw }, q: [], seq: 0, idle: 0, own: 0, flat: false, t: 0, hit: 0, engine: false, horn: false, thr: 0, hist: [], burn: 0 };
    if (y === void 0) c.y = groundHeight(this.m, x, z) + 0.02;
    this.cars.set(c.id, c);
    if (d.trunk) {
      const t = this.addCont("trunk", x, c.y, z, yaw, d.trunk, c.team);
      t.ref = c.id;
      c.cont = t.id;
    }
    this.mark("V", c.id);
    return c;
  }
  removeCar(c) {
    for (const s of c.seats) {
      const a = this.actors.get(s);
      if (a) this.leaveCar(a);
    }
    if (c.cont) this.dropCont(c.cont);
    this.cars.delete(c.id);
    this.mark("V", c.id);
  }
  enterCar(a, c, seat) {
    if (c.seats[seat] || c.hp <= 0) {
      const f = c.seats.indexOf(0);
      if (f < 0 || c.hp <= 0) return false;
      seat = f;
    }
    c.seats[seat] = a.id;
    a.car = c.id;
    a.seat = seat;
    a.act = null;
    a.open = 0;
    a.rel = 0;
    c.t = this.t;
    if (seat === 0) {
      c.engine = true;
      c.own = a.id;
      c.lights = this.night || c.lights;
    }
    this.snd("cardoor", c.x, c.y, c.z, 22);
    this.mark("V", c.id);
    return true;
  }
  leaveCar(a) {
    const c = this.cars.get(a.car);
    a.car = 0;
    if (!c) return;
    const s = a.seat;
    if (c.seats[s] === a.id) c.seats[s] = 0;
    if (s === 0) {
      c.engine = false;
      c.horn = false;
      c.thr = 0;
      c.steer = 0;
    }
    this.mark("V", c.id);
    const d = CARS[c.k];
    const sx = (d.seats[s]?.[0] ?? -0.4) < 0 || d.two ? -1 : 1;
    const fx = fwdX(c.yaw), fz = fwdZ(c.yaw);
    const tries = [[sx * (d.hw + 0.5), 0], [-sx * (d.hw + 0.5), 0], [sx * (d.hw + 0.5), 1.4], [0, d.hl + 0.6], [0, -d.hl - 0.6]];
    let done = false;
    for (const [l, b] of tries) {
      const x = c.x - fz * l - fx * b, z = c.z + fx * l - fz * b;
      const g = this.col.ground(x, z, 0.25, c.y + 0.9, c.id);
      if (this.col.ceiling(x, z, 0.28, g.y + 0.5) < g.y + 1.7 || this.col.overlapBox(x, z, g.y + 0.5, g.y + 1.7, 0.25, 0.25, 0, 1)) continue;
      a.mv = newMove(x, g.y, z);
      done = true;
      break;
    }
    if (!done) a.mv = newMove(c.x, c.y + d.h + 0.1, c.z);
    a.mv.vx = c.vx * 0.4;
    a.mv.vz = c.vz * 0.4;
    const v = Math.abs(carSpeed(c));
    if (v > 9) this.hurt(a, (v - 9) * 4, null, "fall");
    a.protect = 0;
    this.snd("cardoor", c.x, c.y, c.z, 22);
  }
  hurtCar(c, dmg, by) {
    if (c.hp <= 0) return;
    if (by && by.team === COP && c.k === "armored") return;
    c.hp -= dmg;
    c.hit = this.t;
    this.mark("V", c.id);
    if (c.hp <= 0) {
      c.hp = 0;
      c.burn = 6;
      c.engine = false;
      this.fx("smokebig", c.x, c.y + 1, c.z, 120, { id: c.id });
    }
  }
  // ---------- Behållare ----------
  addCont(k, x, y, z, yaw, n3, team) {
    const c = { id: this.id(), k, x, y, z, yaw, s: Array.from({ length: n3 }, () => null), t: 0, team };
    this.conts.set(c.id, c);
    if (k !== "trunk") this.mark("C", c.id);
    return c;
  }
  dropCont(id) {
    if (!this.conts.delete(id)) return;
    this.mark("C", id);
    for (const a of this.actors.values()) if (a.open === id) a.open = 0;
  }
  /** Lägger en väska på marken med innehållet. */
  dropBag(items, x, y, z, team, ev = false) {
    const l = items.filter((s) => !!s);
    if (!l.length) return null;
    const gg = this.col.gangVid(x, y + 0.5, z), g = gg ? { y: gg.golv(gg.langs(x, z)) } : this.col.ground(x, z, 0.2, y + 0.6);
    for (const c2 of this.conts.values()) if (c2.k === "bag" && !c2.ev === !ev && Math.hypot(c2.x - x, c2.z - z) < 1.1 && Math.abs(c2.y - g.y) < 0.6 && nItems(c2.s) + l.length <= c2.s.length) {
      for (const i of l) {
        const f = c2.s.indexOf(null);
        c2.s[f] = i;
      }
      c2.t = this.t + 300;
      this.mark("C", c2.id);
      return c2;
    }
    const c = this.addCont("bag", x, Math.max(g.y, WATER_Y), z, this.rng.next() * 6.28, Math.max(12, l.length), team);
    l.forEach((i, k) => c.s[k] = i);
    c.t = this.t + 300;
    c.ev = ev;
    if (gg) c.nb = true;
    return c;
  }
  giveOrDrop(a, k, n3, d, m) {
    const left = give(a, k, n3, d, m);
    this.emit({ e: "got", to: a.id, k, n: n3 - left });
    if (left > 0) {
      this.dropBag([mk(k, left, d, m)], a.mv.x + fwdX(a.yaw) * 0.6, a.mv.y, a.mv.z + fwdZ(a.yaw) * 0.6, a.team);
      this.toast(a, "Fullt! Resten ligger p\xE5 marken.", "bad");
    }
  }
  fillLoot(c) {
    const r = this.rng, s = c.s;
    s.fill(null);
    let i = 0;
    const p = (k, a, b, ch = 1, d, m) => {
      if (i < s.length && r.chance(ch)) s[i++] = mk(k, r.int(a, b), d, m);
    };
    switch (c.lk) {
      case "trash":
        p("cloth", 8, 25, 0.8);
        p("metal", 20, 60, 0.7);
        p("tech", 1, 3, 0.35);
        p("energy", 1, 1, 0.25);
        p("dirty", 50, 300, 0.3);
        p("potato", 3, 10, 0.3);
        p("bandage", 1, 1, 0.2);
        break;
      case "tool":
        p("metal", 60, 160);
        p("fuel", 8, 20, 0.6);
        p("axe", 1, 1, 0.15);
        p("pick", 1, 1, 0.2);
        p("hammer", 1, 1, 0.15);
        p("tech", 2, 5, 0.5);
        p("pickset", 1, 1, 0.35);
        p("powder", 20, 60, 0.4);
        break;
      case "weapon":
        p("a9", 10, 30, 0.7);
        p("a12", 4, 10, 0.4);
        p("a357", 4, 12, 0.3);
        p("powder", 30, 80, 0.6);
        p("pistol", 1, 1, 0.3, 6);
        p("revolver", 1, 1, 0.1, 4);
        p("shotgun", 1, 1, 0.12, 2);
        p("vest1", 1, 1, 0.25, 50);
        p("smoke", 1, 1, 0.3);
        p("a556", 10, 25, 0.2);
        break;
      case "tech":
        p("tech", 4, 12);
        p("gpu", 1, 1, 0.3);
        p("usb", 1, 1, 0.3);
        p("wire", 1, 1, 0.15);
        p("metal", 30, 80, 0.6);
        p("lamp", 1, 2, 0.3);
        break;
      default:
        p("wood", 80, 220, 0.7);
        p("metal", 40, 120, 0.7);
        p("cloth", 15, 40, 0.6);
        p("tech", 2, 6, 0.5);
        p("soil", 3, 8, 0.4);
        p("seed", 1, 2, 0.35, void 0, this.gene());
        p("bandage", 1, 2, 0.3);
        p("dirty", 100, 700, 0.35);
    }
  }
  gene(bad = 0.42) {
    let o2 = "";
    for (let i = 0; i < 6; i++) o2 += this.rng.next() < bad ? this.rng.pick(["X", "T"]) : this.rng.pick(["G", "S", "H", "D"]);
    return o2;
  }
  // ---------- Skada ----------
  hurt(v, dmg, by, how, o2 = {}) {
    if (v.st === DEAD || v.st === JAIL || v.gone || dmg <= 0 || v.protect > 0 || this.match.over) return;
    if (by && by !== v && by.team === v.team && by.kind === "pl") return;
    if (v.kind === "buyer" || v.kind === "dealer" || v.kind === "desk") return;
    if (!o2.raw && v.arm > 0) {
      const ab = Math.min(v.arm, dmg * 0.55);
      v.arm -= ab;
      dmg -= ab;
      const q = v.inv[S_VEST];
      if (q) {
        q.d = Math.round(v.arm);
        if (v.arm <= 0) v.inv[S_VEST] = null;
      }
    }
    v.hp -= dmg;
    v.hurtT = 0;
    if (by) {
      v.lastHit = by.id;
      v.lastHitT = this.t;
    }
    this.emit({ e: "hurt", to: v.id, d: Math.round(dmg), dx: o2.dx ?? 0, dz: o2.dz ?? 0, how });
    if (v.act && dmg > 6) {
      v.act = null;
    }
    if (v.dr && dmg > 3) slappDron(this, v);
    if (by && by !== v) this.emit({ e: "hit", to: by.id, d: Math.round(dmg), h: !!o2.head, k: v.hp <= 0, v: v.id });
    if (v.npc && by) this.emit({ e: "_npchurt", v: v.id, by: by.id });
    if (v.hp > 0) return;
    if (v.st === DOWN) {
      this.kill(v, by, how);
      return;
    }
    if (v.kind === "pl") {
      v.hp = 40;
      v.st = DOWN;
      v.stT = DOWN_T;
      v.act = null;
      v.open = 0;
      v.rel = 0;
      v.stun = 0;
      v.hands = false;
      if (v.car) this.leaveCar(v);
      this.snd("down", v.mv.x, v.mv.y, v.mv.z, 40);
      if (by && by !== v) {
        by.stats.down++;
        this.emit({ e: "feed", a: by.name, at: by.team, b: v.name, bt: v.team, how, k: "down" });
        if (by.team === COP && v.wanted === 0 && !this.armed(v) && v.team === CRIME) this.score(COP, -5, "Sk\xF6t en obev\xE4pnad utan misstanke");
      } else this.emit({ e: "feed", a: "", at: 0, b: v.name, bt: v.team, how, k: "down" });
    } else this.kill(v, by, how);
  }
  kill(v, by, how) {
    if (v.car) this.leaveCar(v);
    v.st = DEAD;
    v.stT = v.kind === "pl" ? RESPAWN_T : 60;
    v.hp = 0;
    v.act = null;
    v.open = 0;
    v.stats.deaths++;
    const p = v.mv;
    this.emit({ e: "feed", a: by && by !== v ? by.name : "", at: by?.team ?? 0, b: v.name, bt: v.team, how, k: "dead" });
    this.snd("die", p.x, p.y, p.z, 30);
    if (v.kind === "pl") {
      const items = [];
      v.inv.forEach((s, i) => {
        if (!s) return;
        if (v.team === COP) {
          if (ITEMS[s.k]?.cat === "goods" || s.k === "dirty" || s.k === "evid" || i !== S_VEST && ["rifle", "pump", "smg", "hunter", "charge", "drone"].includes(s.k)) items.push(s);
        } else if (s.k !== "rock") items.push(s);
        v.inv[i] = null;
      });
      this.dropBag(items, p.x, p.y, p.z, v.team);
      v.craft = [];
      if (by && by.team === COP && v.team === CRIME) {
        v.wanted = 0;
      }
    } else if (v.team === CIV && by && by.kind === "pl") {
      if (by.team === COP) this.score(COP, -10, "Civil skadad");
      else this.crime(by, 3, "mord");
      this.dropBag([mk("dirty", this.rng.int(60, 400))], p.x, p.y, p.z, CIV);
    } else if (v.team === GUARD && by && by.team === CRIME) {
      this.crime(by, 2, "v\xE4pnat \xF6verfall");
      this.dropBag([mk("a9", this.rng.int(8, 20)), this.rng.chance(0.4) ? mk("pistol", 1, 5) : null, this.rng.chance(0.4) ? mk("bandage", 1) : null], p.x, p.y, p.z, CIV);
    }
  }
  armed(a) {
    if (a.sits) return false;
    const k = heldK(a);
    return !!GUNS[k] && k !== "taser";
  }
  score(t, n3, why) {
    this.match.pts[t] = Math.max(0, this.match.pts[t] + n3);
    if (Math.abs(n3) >= 1) this.emit({ e: "pts", tm: t, n: n3, why });
  }
  /** Någon begick ett brott. Blir efterlyst om någon såg det utan mask. */
  /** Sant första gången, sedan tyst i t sekunder. Håller radion läsbar. */
  once(k, t) {
    if ((this.told.get(k) ?? -1) > this.t) return false;
    this.told.set(k, this.t + t);
    return true;
  }
  crime(a, lvl, what) {
    if (a.team !== CRIME) return;
    const tyst = tystnad(this, a.mv.x, a.mv.z);
    let seen = false, cop = false;
    for (const b of this.actors.values()) {
      if (b === a || b.st !== OK || b.gone || b.team === CRIME || tyst && b.team !== COP) continue;
      if (b.kind === "buyer" || b.kind === "dealer") continue;
      if (dist2(a.mv.x, a.mv.z, b.mv.x, b.mv.z) < (b.team === COP ? 70 : FOLK.has(b.key) ? 12 : 32) && this.sees(b, a, 70)) {
        seen = true;
        if (b.team === COP && b.kind === "pl") cop = true;
      }
    }
    if (!seen) return;
    const lv = a.mask && !cop ? Math.max(0, lvl - 3) : lvl;
    if (lv > 0) {
      const was = a.wanted;
      a.wanted = Math.min(5, Math.max(a.wanted, lv) + (a.wanted >= lv && was < 5 ? 0.5 : 0));
      a.wantT = 70 + 40 * a.wanted;
      a.seenT = 0;
      if (Math.floor(a.wanted) > Math.floor(was)) {
        this.toast(a, `Efterlyst f\xF6r ${what}`, "bad");
        if (this.once("w" + a.id + what, 30)) this.team(COP, `Efterlyst: ${a.name}, ${what}. ${beskriv(a.look)}.`, "cop");
      }
    } else if (a.mask && this.once("m" + a.id + what, 40)) this.team(COP, `Maskerad person: ${what} vid ${this.place(a.mv.x, a.mv.z)}. ${beskriv(a.look)}.`, "cop");
  }
  /** Närmaste platsnamn i ord. */
  place(x, z) {
    let b = "ok\xE4nd plats", d = 60;
    for (const s of this.m.shells) {
      const q = dist2(x, z, s.x, s.z);
      if (q < d && q < 26) {
        d = q;
        b = nice(s.name);
      }
    }
    if (d < 26) return b;
    for (const v of this.m.villages) if (dist2(x, z, v.x, v.z) < v.r + 25) return v.name;
    for (const e of this.m.extracts) if (dist2(x, z, e.x, e.z) < 35) return e.name;
    if (x > -131 && x < 131 && z > 6) return z > 172 ? "hamnen" : z < 74 ? x < -62 ? "Norra infarten" : x > 62 ? "industriomr\xE5det" : "Norrmalm" : x < 0 ? "V\xE4stra centrum" : "\xD6stra centrum";
    return z < -120 ? "norra skogen" : x < -60 ? "v\xE4stra skogen" : x > 60 ? "\xF6stra skogen" : "skogen norr om stan";
  }
  // ---------- Dörrar ----------
  setDoor(i, open) {
    const d = this.doors[i];
    if (d.open === open) return;
    const s = this.sol.doors[i];
    if (open) this.col.remove(s);
    else {
      for (const a of this.actors.values()) if (!a.gone && !a.car && this.col.overlapXZ(s, a.mv.x, a.mv.z, 0.34) && Math.abs(a.mv.y - s.y0) < 2) {
        d.t = this.t + 1.5;
        return;
      }
      this.col.add(s);
    }
    d.open = open;
    if (LOCKED.has(this.m.doors[i].lock)) this.grid.dirty(s.x, s.z, 2);
    d.t = this.t + (this.m.doors[i].look === "vault" ? 1e9 : this.m.doors[i].look === "garage" ? 14 : 5);
    const q = this.m.doors[i];
    this.snd(q.look === "glass" ? "doorglass" : q.look === "garage" ? "garage" : q.look === "vault" ? "vault" : q.look === "wood" ? "doorwood" : "doorsteel", q.x, q.y + 1, q.z, 26);
    this.mark("d", i);
  }
  breakPane(i) {
    if (this.panes[i]) return;
    this.panes[i] = this.t + 240;
    this.col.remove(this.sol.panes[i]);
    const p = this.m.panes[i];
    this.fx("glass", p.x, (p.y0 + p.y1) / 2, p.z, 60, { hw: p.hw, hh: (p.y1 - p.y0) / 2, yaw: p.yaw });
    this.snd("glass", p.x, p.y0 + 1, p.z, 60);
    this.mark("g", i);
  }
  // ---------- Sitta ----------
  /** Sätter sig på plats id (se sitsar.ts). Man reser sig genom att gå, hoppa, sikta eller trycka E igen. */
  sitt(a, id) {
    const e = urEgetId(id), d = id < 0 ? this.deps.get(e[0]) : null, s = id >= 0 ? sitsar(this.m)[id] : d ? egenSits(d, e[1]) : null;
    if (!s || a.car || a.sits || this.sitsTagen(s.x, s.z, s.y, a)) return;
    const m = a.mv, yaw = s.yaw ?? a.yaw;
    a.sits = { id, x: s.x, y: s.y, z: s.z, yaw, bx: m.x, by: m.y, bz: m.z, t: this.t, still: false };
    a.mv = newMove(s.x, s.y, s.z);
    a.mv.st = m.st;
    a.mv.cr = 0.75;
    a.yaw = yaw;
    a.emote = SITTER;
    a.emT = 1e9;
    a.rel = 0;
    a.ads = 0;
    this.snd("cloth", s.x, s.y + 0.5, s.z, 9);
  }
  sitsTagen(x, z, y, me = null) {
    for (const b of this.actors.values()) if (b !== me && !b.gone && Math.abs(b.mv.x - x) < 0.45 && Math.abs(b.mv.z - z) < 0.45 && Math.abs(b.mv.y - y) < 1) return true;
    return false;
  }
  /** Reser sig: till en ledig fläck framför sitsen, annars bredvid, annars dit man stod innan. */
  res(a) {
    const s = a.sits;
    if (!s) return;
    a.sits = null;
    if (a.emote === SITTER) {
      a.emote = 0;
      a.emT = 0;
    }
    if (Math.abs(a.mv.x - s.x) > 0.5 || Math.abs(a.mv.z - s.z) > 0.5) return;
    const c = Math.cos(s.yaw), n3 = Math.sin(s.yaw), st = a.mv.st;
    let to = [s.bx, s.by, s.bz];
    for (const [f, r] of [[0.6, 0], [0.85, 0], [0.5, 0.6], [0.5, -0.6], [0, 0.8], [0, -0.8], [-0.66, 0]]) {
      const p = { x: s.x - n3 * f + c * r, z: s.z - c * f - n3 * r }, x = p.x, z = p.z;
      if (this.col.pushOut(p, R, s.by + STEP, s.by + STAND, NN) || !this.col.los(s.x, s.y + 0.95, s.z, x, s.by + 0.95, z, F_MOVE)) continue;
      const g = this.col.ground(x, z, R * 0.72, s.by + 0.3).y;
      if (Math.abs(g - s.by) > 0.35) continue;
      to = [x, g, z];
      break;
    }
    a.mv = newMove(...to);
    a.mv.st = st;
  }
  /** Den som sitter bland folket utan mask är svår att känna igen, så länge polisen inte redan hade ögonen på en eller kommer riktigt nära. */
  smalter(a) {
    return !!a.sits && a.sits.id >= 0 && !a.mask && a.st === OK && !a.act;
  }
  dold(a, c) {
    return this.smalter(a) && a.seenT > 2 && dist2(a.mv.x, a.mv.z, c.mv.x, c.mv.z) > 9;
  }
  // ---------- Input ----------
  modOf(a) {
    const st = a.st !== OK && a.st !== DOWN;
    return { speed: heavy(a.inv) * a.speedM * (a.food > 0 ? 1.06 : 1) * (a.act && a.act.k !== "heal" ? 0.6 : a.act ? 0.7 : 1), down: a.st === DOWN, sit: !!a.sits, frozen: st || a.stun > 0 || a.hands || !!(a.act && FREEZE.has(a.act.k)) || a.emote > 0, noSprint: !!a.act || a.rel > 0 || count(a.inv, "gold") > 1, own: 0, lad: !a.bot || !!a.kl, las: a.mv.tn ? gangLas(this, a) : 0 };
  }
  applyInput(a, i) {
    if (a.dr) {
      a.seq = i.s;
      a.pb = a.b;
      a.b = i.b | 0;
      if (flygSteg(this, a, i)) return;
    }
    if (i.b & B_DRON) {
      a.seq = i.s;
      a.pb = a.b;
      a.b = 0;
      if (a.st === OK && !a.car) stepPilot(a.mv, a.yaw, this.col);
      return;
    }
    a.seq = i.s;
    a.pb = a.b;
    a.b = i.b | 0;
    a.yaw = wrapAngle(+i.yaw || 0);
    a.pitch = clamp(+i.pitch || 0, -1.55, 1.55);
    a.ay = wrapAngle(+i.ay || 0);
    a.ap = clamp(+i.ap || 0, -1.57, 1.57);
    const ror = Math.abs(i.mx) + Math.abs(i.mz) > 0.1;
    if (a.sits) {
      if (!ror && !(i.b & UPP)) a.sits.still = true;
      else if (a.sits.still || this.t - a.sits.t > 0.8) this.res(a);
      if (a.sits) a.yaw = a.sits.yaw;
    } else if (a.emote && (ror || i.b & ~B_CROUCH)) a.emote = 0;
    if (a.car) {
      const c = this.cars.get(a.car);
      if (!c) {
        a.car = 0;
        return;
      }
      if (a.seat === 0 && a.st === OK) {
        const gr = this.gripAt(c.x, c.z);
        const h = stepCar(c, a.stun > 0 ? 0 : i.mx, a.stun > 0 ? 0 : i.mz, i.b, this.col, TICK, gr);
        c.seq = i.s;
        c.idle = 0;
        const hn = (i.b & 1024) !== 0;
        if (hn && !c.horn) honk(this, a, c.x, c.z);
        c.horn = hn;
        if (h) this.crash(c, h.v, h.x, h.z, a);
        this.carHits(c, a);
      }
      const p = seatPos(c, a.seat);
      a.mv.x = p.x;
      a.mv.y = c.y;
      a.mv.z = p.z;
      a.mv.vx = c.vx;
      a.mv.vz = c.vz;
      a.mv.vy = 0;
    } else {
      const lin = a.mv.lad >= LINA;
      stepMove(a.mv, i, this.col, a.kind === "pl" ? this.modOf(a) : MOD0);
      if (lin && a.mv.lad < LINA) this.snd("linstopp", a.mv.x, a.mv.y + 1.6, a.mv.z, 26);
      if (a.mv.land > 0) {
        const v2 = a.mv.land;
        a.mv.land = 0;
        if (v2 > 12.5) this.hurt(a, (v2 - 12.5) * 11, null, "fall", { raw: true });
        this.snd("land", a.mv.x, a.mv.y, a.mv.z, 14, clamp(v2 / 14, 0.3, 1), a.id);
      }
    }
    const v = Math.hypot(a.mv.vx, a.mv.vz);
    a.noise = Math.max(a.noise, a.car ? 45 : a.mv.lad >= LINA ? 30 : a.mv.lad > 0 && a.mv.vy ? 9 : (v > 5 ? 22 : v > 2.6 ? 13 : v > 0.5 ? 4 : 0) * (a.mv.tn ? 0.35 : 1));
    stepWeapon(this, a, i);
  }
  gripAt(x, z) {
    const k = groundKindAt(this.m, x, z);
    const g = k === "asphalt" || k === "walk" || k === "concrete" ? 1 : k === "cobble" ? 0.93 : k === "dirt" || k === "gravel" ? 0.82 : 0.68;
    return g * (1 - this.wet * 0.16);
  }
  crash(c, v, x, z, by) {
    if (v < 3.5) return;
    if (this.t - c.hit < 0.25 && v < 8) return;
    c.hit = this.t;
    this.snd("crash", x, c.y + 0.6, z, 80, clamp(v / 18, 0.3, 1));
    this.fx("sparks", x, c.y + 0.6, z, 60);
    this.hurtCar(c, v * v * 0.55, by);
    if (v > 11) for (const s of c.seats) {
      const a = this.actors.get(s);
      if (a) this.hurt(a, (v - 11) * 3.2, null, "crash");
    }
  }
  /** Något löst har blivit påkört eller bortsprängt: hindret är borta och alla i närheten får se det flyga. */
  falla(i, vx, vy, vz, c) {
    const q = this.col.losa.get(i);
    if (!q || this.valt.has(i)) return;
    const p = this.m.props[i], r = (n3) => Math.round(n3 * 100) / 100;
    for (const s of q.s) this.col.remove(s);
    this.valt.set(i, this.t + LIGGER2);
    this.grid.dirty(p.x, p.z, Math.max(2, (p.w ?? 1) / 2 + 1));
    this.mark("l", i);
    this.emit({ e: "valt", i, x: p.x, y: p.y, z: p.z, vx: r(vx), vy: r(vy), vz: r(vz), c: c?.id ?? 0, r: 140 });
    if (!c) return;
    const v2 = vx * vx + vz * vz;
    c.t = this.t;
    if (v2 > 16) this.hurtCar(c, v2 * q.m * (CARS[c.k].two ? 1.6 : 0.8), null);
    const a = this.actors.get(c.seats[0]);
    if (!a || a.team !== CRIME || v2 < 25) return;
    a.vard = a.vard.filter((t) => this.t - t < 12);
    a.vard.push(this.t);
    if (a.vard.length >= 3 && a.wanted < 1) {
      a.vard = [];
      this.crime(a, 1, "v\xE5rdsl\xF6s k\xF6rning");
    }
  }
  /** Reser det som ligger omkull, när ingen är i närheten och ser det. */
  resLosa() {
    for (const [i, t] of this.valt) {
      if (this.t < t) continue;
      const p = this.m.props[i], q = this.col.losa.get(i);
      if (this.actorNear(p.x, p.z, 48) || this.upptaget(q)) {
        this.valt.set(i, this.t + 10);
        continue;
      }
      this.valt.delete(i);
      for (const s of q.s) this.col.add(s);
      this.grid.dirty(p.x, p.z, Math.max(2, (p.w ?? 1) / 2 + 1));
      this.mark("l", i);
    }
  }
  /** Står det en bil, en byggdel eller en möbel där saken hör hemma? */
  upptaget(q) {
    return q.s.some((s) => !!this.col.overlapBox(s.x, s.z, s.y0 + 0.05, s.y1, s.hx + 0.12, s.hz + 0.12, Math.atan2(s.s, s.c), F_MOVE, (o2) => o2.own > 0 && o2.own < 1e6));
  }
  /** Efter inläsning: det som spelaren har byggt över ska inte stå kvar inne i huset. */
  gomLosa() {
    if (!this.pieces.size && !this.deps.size) return;
    for (const [i, q] of this.col.losa) if (!this.valt.has(i) && this.upptaget(q)) {
      for (const s of q.s) this.col.remove(s);
      this.valt.set(i, this.t + LIGGER2);
    }
  }
  /** Påkörda gående, dörrar och andra bilar. */
  carHits(c, by) {
    const v = Math.hypot(c.vx, c.vz);
    const d = CARS[c.k];
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    if (v > 2.2) for (const a of this.actors.values()) {
      if (a.car || a.gone || a.st === DEAD || a.st === JAIL || Math.abs(a.mv.y - c.y) > 1.5) continue;
      const dx = a.mv.x - c.x, dz = a.mv.z - c.z;
      if (dx * dx + dz * dz > 16) continue;
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) > d.hw + 0.34 || Math.abs(lz) > d.hl + 0.4) continue;
      if (this.t - a.fx < 0.7) continue;
      a.fx = this.t;
      const sd = lx > 0 ? 1 : -1;
      a.mv.vx = c.vx * 1.05 + cs * sd * 2.2;
      a.mv.vz = c.vz * 1.05 - sn * sd * 2.2;
      a.mv.vy = Math.min(5, v * 0.28);
      a.mv.gr = false;
      if (v > 5) {
        this.hurt(a, (v - 4) * (v - 4) * 0.42 * (d.two ? 0.5 : 1) + 6, by, "car", { dx: c.vx / v, dz: c.vz / v });
        this.snd("thump", a.mv.x, a.mv.y + 1, a.mv.z, 35);
      }
    }
    if (v > 3) for (const o2 of this.cars.values()) {
      if (o2 === c) continue;
      const dx = o2.x - c.x, dz = o2.z - c.z, R3 = d.hl + CARS[o2.k].hl;
      if (dx * dx + dz * dz > R3 * R3 || Math.abs(o2.y - c.y) > 1.6) continue;
      const nl = Math.hypot(dx, dz) || 1, nx = dx / nl, nz = dz / nl;
      const rv = (c.vx - o2.vx) * nx + (c.vz - o2.vz) * nz;
      if (rv < 1.2) continue;
      const near4 = this.col.overlapXZ(carShape(o2), c.x + fwdX(c.yaw) * d.hl, c.z + fwdZ(c.yaw) * d.hl, d.hw + 0.25) || this.col.overlapXZ(carShape(o2), c.x - fwdX(c.yaw) * d.hl, c.z - fwdZ(c.yaw) * d.hl, d.hw + 0.25) || this.col.overlapXZ(carShape(o2), c.x, c.z, d.hw + 0.2);
      if (!near4) continue;
      const j = rv * 0.62;
      o2.vx += nx * j;
      o2.vz += nz * j;
      o2.yr += (this.rng.next() - 0.5) * j * 0.16 + clamp((nx * fwdZ(o2.yaw) - nz * fwdX(o2.yaw)) * j * 0.06, -1.5, 1.5);
      c.vx -= nx * j * 0.5;
      c.vz -= nz * j * 0.5;
      o2.t = this.t;
      this.crash(o2, rv * 0.8, (c.x + o2.x) / 2, (c.z + o2.z) / 2, by);
    }
    if (v > 6) {
      for (const s of this.col.query(c.x - 3, c.z - 3, c.x + 3, c.z + 3, [])) if (s.own >= OWN_DOOR + 1e5 && s.own < OWN_DOOR + 2e5 && this.col.overlapXZ(s, c.x + fwdX(c.yaw) * d.hl, c.z + fwdZ(c.yaw) * d.hl, d.hw + 0.3)) this.breakPane(s.own - OWN_DOOR - 1e5);
    }
  }
  // ---------- Tick ----------
  step(dt = TICK) {
    this.t += dt;
    this.tick++;
    const S3 = this.tick;
    if (this.match.over) {
      this.match.overT += dt;
    }
    this.time += dt;
    if (this.time >= DAY_LEN) {
      this.time -= DAY_LEN;
      this.day++;
      this.emit({ e: "day", n: this.day });
    }
    const f = this.time / DAY_LEN;
    this.hour = f < 0.625 ? 6 + f / 0.625 * 15 : (21 + (f - 0.625) / 0.375 * 9) % 24;
    this.night = this.hour < 5.5 || this.hour > 20.5;
    this.weather(dt);
    const dyn = this.col.dynamic;
    dyn.length = 0;
    for (const c of this.cars.values()) dyn.push(carShape(c));
    for (const a of this.actors.values()) {
      if (a.gone) {
        stepNpc(this, a, dt);
        continue;
      }
      this.vitals(a, dt);
      if (a.kind !== "pl") {
        stepNpc(this, a, dt);
        continue;
      }
      if (a.bot) {
        this.applyInput(a, stepBot(this, a, dt));
      } else {
        let n3 = 0;
        a.idle += dt;
        while (a.q.length && n3 < 4) {
          const i = a.q.shift();
          this.applyInput(a, i);
          a.idle = 0;
          n3++;
          if (a.q.length <= 1) break;
        }
        if (a.idle > 0.4) {
          const i = noInput();
          i.s = a.seq;
          const q = a.dr ? this.dron.get(a.dr) : null;
          i.yaw = q ? q.yaw : a.yaw;
          i.pitch = q ? q.pitch : a.pitch;
          i.ay = a.ay;
          i.ap = a.ap;
          i.b = q ? a.b & (B_AIM | B_DRON) : a.b & B_CROUCH;
          this.applyInput(a, i);
        }
      }
      if (a.mv.tn || a.tn) gangKoll(this, a);
      stepAct(this, a, dt);
      this.stepCraft(a, dt);
      a.hist.push(this.t, a.mv.x, a.mv.y, a.mv.z, a.mv.cr);
      if (a.hist.length > 90) a.hist.splice(0, 5);
    }
    this.stepCars(dt);
    stepTraffic(this);
    stepThrown(this, dt);
    stepFires(this, dt);
    stepBase(this, dt);
    if (S3 % 6 === 0 && this.col.gangar.length) stepTunnlar(this);
    stepEcon(this, dt);
    stepPolice(this, dt);
    stepDronar(this, dt);
    if (S3 % 30 === 7) this.second();
    if (this.sig.length) {
      const l = this.sig;
      this.sig = [];
      for (const g of l) signals(this, g);
    }
    if (!this.match.over && this.match.mode === "match") {
      const p = this.match.pts;
      const w2 = p[1] >= this.match.target ? 1 : p[2] >= this.match.target ? 2 : this.day > this.match.days ? p[1] >= p[2] ? 1 : 2 : 0;
      if (w2) {
        this.match.over = w2;
        this.match.overT = 0;
        this.emit({ e: "over", w: w2, p: [p[1], p[2]] });
      }
    }
  }
  weather(dt) {
    this.rainT -= dt;
    if (this.rainT <= 0) {
      if (this.rainW > 0) {
        this.rainW = 0;
        this.rainT = 160 + this.rng.next() * 260;
      } else {
        this.rainW = this.rng.range(0.35, 1);
        this.rainT = 70 + this.rng.next() * 110;
      }
    }
    this.rain = damp(this.rain, this.rainW, 0.12, dt);
    if (this.rain < 0.01) this.rain = 0;
    this.wet = clamp(this.wet + (this.rain > 0.1 ? this.rain * 0.05 : -0.012) * dt, 0, 1);
    this.cloud = damp(this.cloud, this.rainW > 0 ? 0.95 : 0.25 + 0.3 * Math.sin(this.t * 4e-3), 0.1, dt);
  }
  vitals(a, dt) {
    a.hurtT += dt;
    a.protect = Math.max(0, a.protect - dt);
    a.stun = Math.max(0, a.stun - dt);
    a.flash = Math.max(0, a.flash - dt);
    a.food = Math.max(0, a.food - dt);
    a.noise = Math.max(0, a.noise - 60 * dt);
    a.emT = Math.max(0, a.emT - dt);
    if (a.emote && a.emT <= 0) a.emote = 0;
    if (a.kind !== "pl") return;
    const mk22 = a.inv[S_MASK]?.k === "mask" && a.team === CRIME;
    if (a.mask !== mk22) {
      a.mask = mk22;
      this.mark("A", a.id);
    }
    const v = a.inv[S_VEST];
    a.arm = v ? v.d ?? (v.k === "vest2" ? 100 : 50) : 0;
    if (a.sits && (a.emote !== SITTER || a.st !== OK || a.stun > 0 || a.hands || a.car || a.sits.id < 0 && !this.deps.has(urEgetId(a.sits.id)[0]))) this.res(a);
    if (a.st === OK && a.hurtT > 9 && a.hp < 60) a.hp = Math.min(60, a.hp + 2.2 * dt);
    if (a.sits && a.hurtT > 5) {
      a.hp = Math.min(100, a.hp + 3 * dt);
      a.mv.st = Math.min(1, a.mv.st + dt * 0.2);
    }
    if (a.st === DOWN) {
      a.stT -= dt;
      if (a.stT <= 0) this.kill(a, this.actors.get(a.lastHit) ?? null, "bleed");
    } else if (a.st === DEAD) {
      a.stT -= dt;
      if (a.stT <= 0 && !this.match.over) this.respawn(a);
    } else if (a.st === JAIL) {
      a.stT -= dt;
      if (a.stT <= 0) this.release(a, false);
    }
    if (a.wanted > 0) {
      a.seenT += dt;
      if (a.seenT > 6) a.wantT -= dt * (a.seenT > 25 ? 1.6 : 1) * (this.smalter(a) ? 1.8 : 1);
      if (a.wantT <= 0) {
        const got = a.team === CRIME && a.st === OK && a.wanted >= 2 && a.hunt > 3 && this.once("undan" + a.id, 120);
        a.wanted = 0;
        a.hunt = 0;
        if (got) this.score(CRIME, AWAY, "Skakade av sig polisen");
        this.toast(a, got ? `Du skakade av dig polisen. +${AWAY} po\xE4ng` : "Du \xE4r inte l\xE4ngre efterlyst", "good");
      }
    } else a.hunt = 0;
    if (a.mv.y < -7 && !a.mv.tn) {
      a.mv.y = 2;
    }
  }
  respawn(a) {
    const base = a.team === COP ? this.m.spawns.police : this.m.spawns.crime;
    let s = base[a.slot % base.length];
    const bed = a.bed ? this.deps.get(a.bed) : null;
    if (bed && bed.team === a.team) s = { x: bed.x, y: bed.y + 0.1, z: bed.z, yaw: bed.yaw };
    else a.bed = 0;
    a.mv = newMove(s.x, s.y, s.z);
    a.yaw = s.yaw;
    a.hp = bed && bed.k !== "bed2" ? 70 : 100;
    a.st = OK;
    a.stT = 0;
    a.protect = 4;
    a.stun = 0;
    a.flash = 0;
    a.wanted = 0;
    a.car = 0;
    this.kit(a);
    a.hist = [];
    this.emit({ e: "spawn", to: a.id, x: s.x, y: s.y, z: s.z, yaw: s.yaw });
    this.mark("A", a.id);
  }
  /** Gripande. Den som inte gjort något olagligt och inte har något på sig måste släppas direkt. */
  jail(a, by) {
    if (a.car) this.leaveCar(a);
    let val = 0;
    for (const s of a.inv) if (s) val += (ITEMS[s.k]?.hot ?? 0) * s.n;
    const cause = a.wanted > 0 || a.mask || this.armed(a) || val >= 500 || this.bases.some((b) => b.state === "raid" && dist2(b.x, b.z, a.mv.x, a.mv.z) < b.r + 14) || by.lastHit === a.id && this.t - by.lastHitT < 40;
    if (!cause) {
      a.st = OK;
      a.stT = 0;
      a.hp = Math.max(60, a.hp);
      a.hands = false;
      a.stun = 0;
      a.act = null;
      a.protect = 4;
      this.mark("A", a.id);
      this.score(COP, -5, "Felaktigt gripande");
      this.toast(by, "Fel person! Inget olagligt hittat. \u22125 po\xE4ng", "bad");
      this.toast(a, "De hittade inget. Du \xE4r fri att g\xE5.", "good");
      return;
    }
    const c = this.m.cells[a.slot % this.m.cells.length];
    a.inv.forEach((s, i) => {
      if (s && illegal(s.k)) a.inv[i] = null;
    });
    const n3 = Math.min(12, Math.floor(val / 2e3));
    if (n3 > 0) this.giveOrDrop(by, "evid", n3);
    a.st = JAIL;
    a.stT = JAIL_T + 5 * Math.floor(a.wanted);
    a.hp = 60;
    a.act = null;
    a.open = 0;
    a.hands = false;
    a.stun = 0;
    a.wanted = 0;
    a.mv = newMove(c.x + (a.slot > 1 ? 0.8 : 0), c.y, c.z);
    a.yaw = 0;
    a.craft = [];
    this.mark("A", a.id);
    by.stats.arr++;
    this.match.arrests++;
    this.score(COP, 4, "Gripande");
    this.budget += 400;
    this.emit({ e: "gjort", to: by.id, k: "grip" });
    this.emit({ e: "feed", a: by.name, at: COP, b: a.name, bt: a.team, how: "cuffs", k: "arrest" });
    this.emit({ e: "spawn", to: a.id, x: a.mv.x, y: a.mv.y, z: a.mv.z, yaw: Math.PI });
    this.toast(a, `Gripen av ${by.name}. ${n3 > 0 ? "Allt olagligt \xE4r beslagtaget." : ""}`, "bad");
    for (const b of this.bases) addEv(this, b, 12, "gripanden");
  }
  release(a, broke) {
    a.st = OK;
    a.stT = 0;
    a.hp = Math.max(60, a.hp);
    if (!broke) {
      a.mv = newMove(-84, 0.14, 100 + a.slot * 1.4);
      a.yaw = -Math.PI / 2;
      for (const k of ["rock", "plan", "bandage"]) if (!count(a.inv, k)) this.giveOrDrop(a, k, 1);
      a.protect = 5;
      this.emit({ e: "spawn", to: a.id, x: a.mv.x, y: a.mv.y, z: a.mv.z, yaw: a.yaw });
      this.toast(a, "Frisl\xE4ppt. H\xE5ll dig borta fr\xE5n stationen.", "info");
    } else {
      a.wanted = 2;
      a.wantT = 120;
      this.toast(a, "Du \xE4r ute! Spring!", "crime");
    }
    this.mark("A", a.id);
  }
  stepCars(dt) {
    for (const c of this.cars.values()) {
      const drv = this.actors.get(c.seats[0]);
      if (drv && drv.idle > 0.4) c.idle += dt;
      if (!c.seats[0]) {
        const v = Math.hypot(c.vx, c.vz);
        if (v > 0.05 || !c.gr || this.t - c.t < 1.5 || this.t - c.hit < 1) {
          const h = stepCar(c, 0, 0, v > 0.4 ? 0 : 1, this.col, dt, this.gripAt(c.x, c.z));
          if (h && h.v > 3) this.crash(c, h.v, h.x, h.z, null);
          if (v < 0.05) {
            c.vx = c.vz = 0;
            c.yr = 0;
          }
        }
      }
      const t = c.cont ? this.conts.get(c.cont) : null;
      if (t) {
        t.x = c.x - fwdX(c.yaw) * CARS[c.k].hl;
        t.z = c.z - fwdZ(c.yaw) * CARS[c.k].hl;
        t.y = c.y;
      }
      c.hist.push(this.t, c.x, c.y, c.z, c.yaw);
      if (c.hist.length > 90) c.hist.splice(0, 5);
      if (c.burn > 0) {
        c.burn -= dt;
        if (c.burn <= 0) {
          this.emit({ e: "_boomcar", id: c.id });
          c.burn = -1;
          c.t = this.t + 60;
        }
      } else if (c.hp <= 0 && c.burn < 0 && this.t > c.t) this.resetCar(c);
      if (this.tick % 90 === c.id % 90) {
        const far = dist2(c.x, c.z, c.home.x, c.home.z) > 25;
        if ((far || c.hp < CARS[c.k].hp * 0.4 || c.flat) && !c.seats.some((s) => s) && this.t - c.t > 210 && !c.ev && !this.players().some((p) => dist2(p.mv.x, p.mv.z, c.x, c.z) < 45 || dist2(p.mv.x, p.mv.z, c.home.x, c.home.z) < 30) && (!t || nItems(t.s) === 0)) this.resetCar(c);
        if (c.y < WATER_Y - 0.4 && c.hp <= 0 && this.t - c.t > 40) this.resetCar(c);
      }
    }
  }
  resetCar(c) {
    for (const s of c.seats) {
      const a = this.actors.get(s);
      if (a) this.leaveCar(a);
    }
    if (c.ev) {
      this.removeCar(c);
      return;
    }
    c.x = c.home.x;
    c.z = c.home.z;
    c.yaw = c.home.yaw;
    c.y = groundHeight(this.m, c.x, c.z) + 0.05;
    c.vx = c.vy = c.vz = c.yr = 0;
    c.hp = CARS[c.k].hp;
    c.flat = false;
    c.burn = 0;
    c.siren = false;
    c.lights = false;
    c.t = this.t;
    c.pitch = c.roll = 0;
    if (c.k === "sport") c.lock = true;
    this.mark("V", c.id);
  }
  // ---------- Tillverkning ----------
  benchLevel(a) {
    let l = 0;
    for (const d of this.deps.values()) if (DEPLOY[d.k].use === "bench" && d.team === a.team && Math.hypot(d.x - a.mv.x, d.z - a.mv.z) < 4.5 && Math.abs(d.y - a.mv.y) < 2.5) l = Math.max(l, +d.k[2]);
    const h = this.m.hideout;
    if (a.team === CRIME && Math.hypot(a.mv.x - h.bench.x, a.mv.z - h.bench.z) < 6) l = Math.max(l, 1);
    return l;
  }
  craft(a, r, n3) {
    const R3 = RECIPES[r];
    if (!R3 || a.st !== OK) return;
    n3 = clamp(Math.floor(n3) || 1, 1, 20);
    if (a.team === COP && !COP_CRAFT.has(R3.out)) {
      this.toast(a, "Polisen h\xE4mtar utrustning i vapenf\xF6rr\xE5det", "bad");
      return;
    }
    if (a.craft.length >= 8) {
      this.toast(a, "K\xF6n \xE4r full", "bad");
      return;
    }
    if (this.benchLevel(a) < R3.wb) {
      this.toast(a, `Kr\xE4ver arbetsb\xE4nk ${R3.wb}`, "bad");
      return;
    }
    if (!pay(a.inv, R3.in, n3)) {
      this.toast(a, "Du saknar material", "bad");
      return;
    }
    a.craft.push({ r, n: n3, t: R3.t });
  }
  cancelCraft(a, i) {
    const j = a.craft[i];
    if (!j) return;
    a.craft.splice(i, 1);
    for (const [k, n3] of Object.entries(RECIPES[j.r].in)) this.giveOrDrop(a, k, n3 * j.n);
  }
  stepCraft(a, dt) {
    const j = a.craft[0];
    if (!j || a.st !== OK) return;
    const R3 = RECIPES[j.r];
    j.t -= dt * (1 + 0.35 * Math.max(0, this.benchLevel(a) - R3.wb));
    if (j.t > 0) return;
    const g = GUNS[R3.out];
    this.giveOrDrop(a, R3.out, R3.n, g ? 0 : R3.out === "vest1" ? 50 : R3.out === "vest2" ? 100 : R3.out === "can" ? 0 : void 0);
    this.snd("craft", a.mv.x, a.mv.y + 1, a.mv.z, 8);
    j.n--;
    j.t = R3.t;
    if (j.n <= 0) a.craft.shift();
  }
  // ---------- En gång per sekund ----------
  second() {
    this.doors.forEach((d, i) => {
      if (d.open && this.t > d.t) {
        const q = this.m.doors[i];
        if (q.look === "vault") return;
        for (const a of this.actors.values()) if (!a.gone && dist2(a.mv.x, a.mv.z, q.x, q.z) < 2.6) return;
        for (const c of this.cars.values()) if (dist2(c.x, c.z, q.x, q.z) < 6) return;
        this.setDoor(i, false);
      }
    });
    this.panes.forEach((p, i) => {
      if (p && this.t > p) {
        const q = this.m.panes[i];
        if (this.players().some((a) => dist2(a.mv.x, a.mv.z, q.x, q.z) < 18)) {
          this.panes[i] = this.t + 20;
          return;
        }
        this.panes[i] = 0;
        this.col.add(this.sol.panes[i]);
        this.mark("g", i);
      }
    });
    const back = (m, k, shapes) => {
      for (const [id, n3] of m) if (n3.left <= 0 && this.t > n3.t) {
        const s = shapes?.get(id);
        if (s) {
          if (this.actorNear(s.x, s.z, 6)) {
            n3.t = this.t + 10;
            continue;
          }
          let blocked2 = false;
          for (const p of this.pieces.values()) if (dist2(p.x, p.z, s.x, s.z) < 4.5) {
            blocked2 = true;
            break;
          }
          if (blocked2) {
            n3.t = this.t + 60;
            continue;
          }
          this.col.add(s);
          this.grid.dirty(s.x, s.z, 2);
        }
        m.delete(id);
        this.mark(k, id);
      }
    };
    if (this.valt.size) this.resLosa();
    back(this.trees, "t", this.sol.trees);
    back(this.rocks, "r", this.sol.rocks);
    back(this.scraps, "k", null);
    for (const c of this.conts.values()) {
      if (c.k === "loot" && c.t && this.t > c.t && !this.actorNear(c.x, c.z, 14)) {
        c.t = 0;
        this.fillLoot(c);
        this.mark("C", c.id);
      }
      if (c.k === "loot" && !c.t && nItems(c.s) === 0) {
        c.t = this.t + 240 + this.rng.next() * 80;
        this.mark("C", c.id);
      }
      if (c.k === "bag" && (nItems(c.s) === 0 || this.t > c.t && !c.ev)) this.dropCont(c.id);
    }
    stepKunder(this);
    laddaDronare(this);
    this.jam = this.jam.filter((j) => j.t > this.t);
    if (this.tick % 300 < 30) this.stepRate();
  }
  actorNear(x, z, r) {
    for (const a of this.actors.values()) if (a.kind === "pl" && dist2(a.mv.x, a.mv.z, x, z) < r) return true;
    return false;
  }
  stepRate() {
    this.rate = clamp(this.rate + (1e3 - this.rate) * 0.035 + this.rng.gauss() * 46, 520, 1750);
    this.rateH.push(Math.round(this.rate));
    if (this.rateH.length > 60) this.rateH.shift();
  }
  sun() {
    return clamp(Math.sin((this.hour - 5.5) / 15.5 * Math.PI), 0, 1) * (1 - this.cloud * 0.55);
  }
  pay(a, n3) {
    if (count(a.inv, "dirty") < n3) {
      this.toast(a, `Du beh\xF6ver ${kr(n3)}`, "bad");
      return false;
    }
    take(a.inv, "dirty", n3);
    return true;
  }
  hasBag(a) {
    return hasBag(a) && !!a.inv[S_BAG];
  }
};
var LOCKED = /* @__PURE__ */ new Set(["locked", "vault", "cell"]);
var FREEZE = /* @__PURE__ */ new Set(["revive", "cuff", "pick", "drill", "cut"]);

// src/shared/net/save.ts
var slots = (s, n3) => Array.from({ length: n3 }, (_, i) => {
  const q = s?.[i];
  return q && ITEMS[q.k] && q.n > 0 ? { k: q.k, n: Math.floor(q.n), ...q.d !== void 0 ? { d: +q.d } : {}, ...q.m !== void 0 ? { m: String(q.m) } : {} } : null;
});
var helt = (mall, q) => {
  const o2 = { ...q };
  for (const [k, v] of Object.entries(mall)) {
    const x = o2[k];
    if (v === void 0) continue;
    if (v === null ? x === void 0 : x === null || typeof x !== typeof v || Array.isArray(x) !== Array.isArray(v)) o2[k] = v;
  }
  return o2;
};
var lista = (q) => Array.isArray(q) ? q.filter((x) => !!x && typeof x === "object") : [];
var tal = (q, d) => typeof q === "number" && Number.isFinite(q) ? q : d;
var KVAR = /* @__PURE__ */ new Set(["still", "dryer", "packer", "gen", "kamin", "sensor"]);
function buret(w2, a) {
  let inv = a.inv;
  for (const d of w2.dron.values()) if (d.own === a.id && d.st !== 4) {
    inv = [...inv];
    const i = inv[d.slot] ? inv.findIndex((q, k) => k < MAIN && !q) : d.slot;
    if (i >= 0) inv[i] = { k: "drone", n: 1, d: Math.round(d.bat) };
  }
  return inv;
}
function saveWorld(w2) {
  return JSON.parse(JSON.stringify({ v: 1, at: Date.now(), time: w2.time, day: w2.day, coins: w2.coins, budget: w2.budget, pts: w2.match.pts, mode: w2.match.mode, pieces: [...w2.pieces.values()], deps: [...w2.deps.values()], conts: [...w2.conts.values()].filter((c) => c.k === "stash" || c.k === "bag"), vil: w2.villages, bases: w2.bases, kund: w2.kund, nid: w2.id(), pl: w2.players().map((a) => {
    const m = narLucka(w2, a) ?? a.mv;
    return { slot: a.slot, team: a.team, name: a.name, key: a.key, bot: a.bot, inv: buret(w2, a), x: m.x, y: m.y, z: m.z, yaw: a.yaw, hp: a.hp, bed: a.bed, look: a.look, stats: a.stats };
  }) }));
}
function loadWorld(w2, d) {
  const s = d;
  if (!s || s.v !== 1 || !Array.isArray(s.pieces)) return false;
  w2.setNext(tal(s.nid, 1e5) + 1);
  w2.time = tal(s.time, w2.time);
  w2.day = tal(s.day, 1);
  w2.coins = tal(s.coins, 0);
  w2.budget = tal(s.budget, 600);
  w2.match.pts = [0, tal(s.pts?.[1], 0), tal(s.pts?.[2], 0)];
  const P2 = lista(s.pieces).filter((p) => PIECES[p.k]).map((p) => helt({ id: 0, k: p.k, x: 0, y: 0, z: 0, yaw: 0, g: 0, hp: pieceHp(p.k, GRADES[p.g] ? p.g : 0), st: 1, b: 0, team: CRIME, hurt: -99 }, p));
  for (const p of P2) {
    p.hurt = -99;
    if (!GRADES[p.g]) p.g = 0;
    if (isRoof(p.k)) p.h = roofMask(p, P2);
    w2.pieces.set(p.id, p);
    const q = pieceShapes(p);
    for (const x of q) w2.col.add(x);
    w2.shp.set(p.id, q);
  }
  const D7 = lista(s.deps).filter((q) => DEPLOY[q.k]).map((q) => helt(nyDep(q.k), q)), finns = new Set(D7.map((q) => q.id));
  for (const q of D7) {
    const f = DEPLOY[q.k];
    q.t = KVAR.has(q.k) ? q.t : 0;
    q.hurt = -99;
    q.s = f.store ? slots(q.s, f.store) : null;
    q.cn = q.cn.filter((c) => finns.has(c));
    q.rr = Array.isArray(q.rr) ? q.rr.filter((c) => finns.has(c)) : [];
    q.rk = q.rr.map(() => "");
    q.rt = q.rr.map(() => 0);
    q.opp = false;
    if (q.k === "saljlucka") {
      q.p = q.on ? 1 : 0;
      q.ku = { ...helt(nyLuck(), q.ku ?? {}), st: 0, pa: 0, sp: 0, nej: 0, prov: 0, miss: 0 };
    }
    if (q.pl) q.pl = nyDep(q.k).pl.map((_, i) => q.pl[i] ? helt({ g: "", gr: 0, w: 0.5, hp: 1, x: false, f: 0 }, q.pl[i]) : null);
    w2.deps.set(q.id, q);
    const sh = depShapes(q);
    if (sh.length) w2.shp.set(q.id, sh.map((s2) => w2.col.add(s2)));
  }
  gangarnaIn(w2);
  for (const c of lista(s.conts)) {
    if (!Array.isArray(c.s)) continue;
    c.s = slots(c.s, c.s.length);
    c.t = c.k === "bag" ? w2.t + 200 : 0;
    w2.conts.set(c.id, c);
  }
  lista(s.vil).forEach((v, i) => {
    const o2 = w2.villages[i];
    if (o2) Object.assign(o2, helt(o2, v), { order: null, dem: helt(o2.dem, v.dem) });
  });
  w2.bases = lista(s.bases).map((q) => {
    const b = helt(nyBas(), q);
    return { ...b, state: b.state === "raid" || b.state === "wait" ? "ready" : b.state, scan: -99, imm: 0, born: -999 };
  });
  for (const p of lista(s.pl)) {
    const a = w2.addPlayer(p.team === 2 ? 2 : 1, String(p.name ?? "Spelare"), sanitizeLook(p.look), true);
    a.key = p.key;
    a.slot = tal(p.slot, a.slot);
    a.inv = slots(p.inv, INV);
    if ([p.x, p.y, p.z].every((q) => Number.isFinite(q))) {
      a.mv.x = p.x;
      a.mv.y = p.y + 0.02;
      a.mv.z = p.z;
    }
    a.yaw = tal(p.yaw, 0);
    a.hp = Math.max(30, tal(p.hp, 100));
    a.bed = tal(p.bed, 0);
    Object.assign(a.stats, helt(a.stats, p.stats));
  }
  w2.kund = { ...helt(nyKund(), s.kund ?? {}), sum: 0, n: 0, sagt: 0 };
  w2.gomLosa();
  w2.groddar = 0;
  w2.baseDirty = w2.stabDirty = true;
  return true;
}

// src/shared/net/room.ts
var r2 = (n3) => Math.round(n3 * 100) / 100;
var r32 = (n3) => Math.round(n3 * 1e3) / 1e3;
var r1 = (n3) => Math.round(n3 * 10) / 10;
var slotRow = (s) => s ? s.m !== void 0 ? [s.k, s.n, s.d ?? null, s.m] : s.d !== void 0 ? [s.k, s.n, Math.round(s.d * 10) / 10] : [s.k, s.n] : 0;
var RP = 175;
var RD = 120;
var RV = 230;
var RA = 165;
var BOTS_C = ["R\xE4ven", "Svarta Molly", "Nisse N\xE4ve", "Loket", "Zlatko", "Fia Falk", "Skrotis", "Dimma"];
var BOTS_P = ["Ass. Lindqvist", "Insp. Bergman", "Ass. Haddad", "Insp. Nystr\xF6m", "Ass. Kova\u010D", "Insp. Ek"];
var Room = class {
  constructor(code, opt, save) {
    this.code = code;
    this.opt = opt;
    this.snapEvery = opt.solo ? 1 : 2;
    const ny = () => new World({ seed: opt.seed ?? Math.floor(Math.random() * 1e6), mode: opt.mode, days: opt.days, target: opt.target });
    this.w = ny();
    if (save) try {
      this.olast = !loadWorld(this.w, save);
    } catch (e) {
      console.error("sparningen gick inte att l\xE4sa", e);
      this.w = ny();
      this.olast = true;
    }
    this.w.skill = opt.skill ?? 1;
    this.fill();
  }
  code;
  opt;
  w;
  cl = /* @__PURE__ */ new Set();
  snapEvery;
  paused = false;
  empty = 0;
  lastT = 0;
  nameI = 0;
  olast = false;
  onSave = null;
  // ---------- Spelare ----------
  /** Fyller tomma platser med bottar. */
  fill() {
    for (const t of [CRIME, COP]) {
      const l = this.w.players(t);
      const want = this.opt.bots ? this.opt.size : 0;
      for (let i = l.length; i < want; i++) {
        const N2 = t === COP ? BOTS_P : BOTS_C;
        const nm = N2[(this.nameI++ * 3 + t) % N2.length];
        const look = randomLook(this.w.rng.int(1, 9e5));
        const a = this.w.addPlayer(t, nm, look, true);
        a.key = "bot";
      }
    }
  }
  join(conn, h) {
    if (h.v !== PROTO) return "Du har en annan version av spelet. Ladda om sidan.";
    const tok = String(h.tok || "").slice(0, 40);
    const name = cleanText(String(h.name || "Spelare"), 16) || "Spelare";
    const w2 = this.w;
    for (const c2 of [...this.cl]) if (c2.tok === tok && tok) {
      this.cl.delete(c2);
      c2.conn.close?.();
    }
    let a = tok ? w2.players().find((p) => p.key === tok) : void 0;
    if (!a) {
      const free = (t) => w2.players(t).filter((p) => p.bot && p.key === "bot").length + Math.max(0, this.opt.size - w2.players(t).length);
      let team = h.team || 0;
      const hum = (t) => w2.players(t).filter((p) => p.key !== "bot").length;
      if (team !== CRIME && team !== COP) team = hum(CRIME) <= hum(COP) ? CRIME : COP;
      if (!free(team)) team = team === CRIME ? COP : CRIME;
      if (!free(team)) return "Rummet \xE4r fullt.";
      const bot = w2.players(team).find((p) => p.key === "bot");
      if (bot && w2.players(team).length >= this.opt.size) w2.removeActor(bot);
      a = w2.addPlayer(team, name, sanitizeLook(h.look), false);
      a.key = tok;
    }
    a.bot = false;
    a.ai = null;
    a.name = name;
    a.look = sanitizeLook(h.look);
    a.q = [];
    a.idle = 0;
    w2.mark("A", a.id);
    w2.actorIn?.(a);
    const c = { conn, a, tok, name, ping: 0, row: /* @__PURE__ */ new Map(), info: /* @__PURE__ */ new Map(), vrow: /* @__PURE__ */ new Map(), vinfo: /* @__PURE__ */ new Map(), ent: /* @__PURE__ */ new Map(), seen: /* @__PURE__ */ new Map(), ev: [], last: {}, n: 0, full: true, cmds: 0, chatT: 0 };
    this.cl.add(c);
    this.empty = 0;
    conn.send({ t: "welcome", v: PROTO, id: a.id, room: this.code, team: a.team, opt: this.opt, tok, T: w2.t });
    w2.team(a.team, `${name} \xE4r med i spelet`, "info");
    if (this.olast) {
      this.olast = false;
      w2.toast(a, "Den sparade v\xE4rlden gick inte att l\xE4sa. Du b\xF6rjar i en ny.", "bad");
    }
    return c;
  }
  leave(c) {
    if (!this.cl.delete(c)) return;
    const a = c.a;
    if (this.w.actors.has(a.id)) {
      a.bot = true;
      a.ai = null;
      a.q = [];
      this.w.team(a.team, `${c.name} l\xE4mnade. En bot tar \xF6ver.`, "info");
      if (!this.opt.bots) this.w.removeActor(a);
    }
  }
  msg(c, m) {
    const a = c.a;
    if (!this.w.actors.has(a.id)) return;
    switch (m.t) {
      case "i": {
        if (!Array.isArray(m.i)) return;
        for (const r of m.i.slice(-8)) {
          if (!Array.isArray(r) || r[0] <= a.seq || a.q.length && r[0] <= a.q[a.q.length - 1].s) continue;
          const i = { s: r[0], mx: +r[1] || 0, mz: +r[2] || 0, yaw: +r[3] || 0, pitch: +r[4] || 0, ay: +r[5] || 0, ap: +r[6] || 0, b: r[7] | 0, rt: clamp(+r[8] || this.w.t, this.w.t - 0.55, this.w.t) };
          a.q.push(i);
        }
        if (a.q.length > 14) a.q.splice(0, a.q.length - 14);
        break;
      }
      case "c":
        if (typeof m.c !== "string" || ++c.cmds > 90) return;
        if (this.paused && m.c !== "close") return;
        command(this.w, a, m.c, Array.isArray(m.a) ? m.a : []);
        break;
      case "chat": {
        if (this.w.t - c.chatT < 0.6) return;
        c.chatT = this.w.t;
        const txt = String(m.txt ?? "").replace(/[\u0000-\u001f<>]/g, "").slice(0, 140).trim();
        if (!txt) return;
        for (const o2 of this.cl) if (m.all || o2.a.team === a.team) o2.conn.send({ t: "chat", from: a.name, team: a.team, txt, all: !!m.all });
        if (!m.all) this.w.onChat?.(a, txt);
        break;
      }
      case "ping":
        c.conn.send({ t: "pong", n: m.n });
        break;
      case "pause":
        if (this.opt.solo) this.paused = !!m.on;
        break;
      case "save":
        if (this.opt.solo) c.conn.send({ t: "saved", data: saveWorld(this.w) });
        break;
      case "look":
        a.look = sanitizeLook(m.look);
        this.w.mark("A", a.id);
        break;
      case "debug":
        if (this.opt.solo) this.debug(a, m.c, m.a);
        break;
      default:
        break;
    }
  }
  debug(a, c, v) {
    const w2 = this.w, n3 = (i) => Number(v[i]) || 0;
    if (c === "give") {
      if (ITEMS[String(v[0])]) w2.giveOrDrop(a, String(v[0]), n3(1) || 1, v[2] === void 0 ? void 0 : n3(2), v[3]);
    } else if (c === "tp") {
      a.mv.x = n3(0);
      a.mv.z = n3(1);
      a.mv.y = v[2] === void 0 ? w2.col.ground(n3(0), n3(1), 0.3, 60).y : n3(2);
      a.mv.vx = a.mv.vz = a.mv.vy = 0;
    } else if (c === "time") w2.time = n3(0) * 720;
    else if (c === "wanted") {
      a.wanted = n3(0);
      a.wantT = 70 + 40 * n3(0);
      a.seenT = n3(1);
    } else if (c === "rain") {
      w2.rainW = n3(0);
      w2.rain = n3(0);
      w2.wet = n3(0) > 0 ? 1 : 0;
      w2.rainT = 400;
      w2.cloud = n3(0) > 0 ? 0.95 : 0.25;
    } else if (c === "raid") {
      for (const b of w2.bases) if (dist2(b.x, b.z, a.mv.x, a.mv.z) < 80) {
        b.ev = 90;
        b.state = "wait";
        b.t = 1;
      }
    } else if (c === "ev") {
      for (const b of w2.bases) if (dist2(b.x, b.z, a.mv.x, a.mv.z) < 120) b.ev = n3(0);
    } else if (c === "kund") {
      w2.kund.nasta = n3(0);
      if (v[1] !== void 0) w2.kund.rykte = n3(1);
    } else if (c === "flyg") {
      const o2 = w2.players(COP).filter((q) => q.bot)[n3(0)];
      if (o2) {
        if (!count(o2.inv, "drone")) w2.giveOrDrop(o2, "drone", 1, 100);
        const b = brain(w2, o2);
        b.start("spanar", 95, spanaFran(b, n3(1), n3(2), { r: n3(3) || 14, h: n3(4) || 17, tid: 90 }), 95);
      }
    } else if (c === "car") {
      let k = null;
      for (const q of w2.cars.values()) if (q.k === String(v[0]) && !q.seats.some((o2) => o2) && (!k || dist2(q.x, q.z, n3(1), n3(2)) < dist2(k.x, k.z, n3(1), n3(2)))) k = q;
      k ??= w2.addCar(String(v[0]), n3(1), n3(2), n3(3), 0);
      k.x = n3(1);
      k.z = n3(2);
      k.yaw = n3(3);
      k.y = w2.col.height(k.x, k.z) + 0.05;
      k.vx = k.vz = 0;
      k.siren = !!v[4];
      k.lights = !!v[4];
      k.engine = !!v[4];
    } else if (c === "bot") {
      const L = [...w2.actors.values()].filter((o3) => o3.bot && o3.kind === "pl" && o3.team === n3(0)), o2 = L[n3(1)];
      if (o2) {
        o2.mv.x = n3(2);
        o2.mv.z = n3(3);
        o2.mv.y = v[4] === void 0 ? w2.col.ground(n3(2), n3(3), 0.3, 60).y : n3(4);
        if (v[5]) {
          const f = o2.inv.findIndex((q, i) => i > 6 && !q);
          if (f > 0) o2.inv[f] = { k: String(v[5]), n: 1, d: 100 };
        }
        if (v[6]) {
          o2.wanted = n3(6);
          o2.wantT = 70 + 40 * n3(6);
          w2.mark("A", o2.id);
        }
      }
    } else if (c === "larm") {
      const q = w2.larm.find((q2) => q2.shell === n3(0));
      if (q) {
        q.till = w2.t + 240;
        q.anar = w2.t + n3(1);
        q.sagt = false;
        q.vila = 0;
      }
    } else if (c === "run") v[0](w2, a);
  }
  // ---------- Loop ----------
  /** Kör ett steg. Anropas 30 gånger i sekunden. */
  tick() {
    const w2 = this.w;
    if (this.paused) {
      for (const c of this.cl) if (++c.n % 6 === 0) this.snap(c, /* @__PURE__ */ new Set(), true);
      return;
    }
    w2.step();
    this.route();
    const S3 = w2.tick;
    for (const c of this.cl) if (S3 % 30 === 0) c.cmds = 0;
    if (S3 % this.snapEvery === 0) {
      const d = w2.dirty;
      w2.dirty = /* @__PURE__ */ new Set();
      for (const c of this.cl) this.snap(c, d, false);
    }
    if (!this.cl.size) {
      this.empty++;
      w2.dirty.clear();
    }
  }
  route() {
    const w2 = this.w, E = w2.ev;
    if (!E.length) return;
    w2.ev = [];
    for (const e of E) {
      const { to, tm, not, r, ...o2 } = e;
      for (const c of this.cl) {
        const a = c.a;
        if (to !== void 0 && to !== a.id) continue;
        if (tm !== void 0 && tm !== a.team) continue;
        if (not === a.id) continue;
        if (r !== void 0 && e.x !== void 0 && this.near(c, e.x, e.z) > r * 1.15 + 6) continue;
        const q = { ...o2 };
        if (r !== void 0) q.r = r;
        for (const k of ["x", "y", "z"]) if (typeof q[k] === "number") q[k] = r2(q[k]);
        c.ev.push(q);
      }
    }
  }
  // ---------- Paket ----------
  flags(a) {
    const v = a.inv[S_VEST]?.k;
    return (a.mask ? AF.mask : 0) | (v === "vest1" ? AF.vest : v === "vest2" ? AF.vest2 : 0) | (a.inv[S_BAG]?.k === "bag" ? AF.bag : 0) | (a.hands ? AF.hands : 0) | (a.stun > 0 ? AF.stun : 0) | (a.lamp ? AF.lamp : 0) | (a.b & B_AIM && !a.car ? AF.aim : 0) | (a.rel > 0 ? AF.rel : 0) | (!a.mv.gr && !a.mv.sw ? AF.air : 0) | (a.mv.sw ? AF.swim : 0) | (a.mv.sp ? AF.sprint : 0) | (a.mv.mt > 0 ? AF.climb : 0) | (a.flash > 0 ? AF.flash : 0) | (a.protect > 0 ? AF.safe : 0) | (a.wanted >= 1 ? AF.wanted : 0) | (a.act ? AF.use : 0) | (a.b & B_FIRE ? AF.fire : 0) | (a.mv.lad >= LINA ? AF.lina : a.mv.lad > 0 ? AF.stege : 0);
  }
  aRow(a) {
    const m = a.mv;
    return [a.id, r2(m.x), r2(m.y), r2(m.z), r32(a.yaw), r32(a.ay), r32(a.ap), r1(m.vx), r1(m.vz), this.flags(a), a.st, a.st === OK && !a.hands ? heldK(a) : "", r1(m.cr), a.dr ? "dron" : a.act?.k ?? "", a.emote, a.car, a.seat, a.kind === "pl" ? 0 : Math.round(a.npc?.mood ?? 0)];
  }
  vRow(c) {
    return [c.id, r2(c.x), r2(c.y), r2(c.z), r32(c.yaw), r32(c.pitch), r32(c.roll), r1(c.vx), r1(c.vz), r2(c.steer), (c.siren ? CF.siren : 0) | (c.lights ? CF.lights : 0) | (c.horn ? CF.horn : 0) | (c.engine ? CF.engine : 0) | (c.flat ? CF.flat : 0) | (c.thr < -0.1 ? CF.brake : 0) | (c.burn > 0 ? CF.burn : 0) | (c.hp <= 0 ? CF.dead : 0) | (c.lock ? CF.lock : 0) | (!c.gr ? CF.air : 0), Math.round(c.hp / CARS[c.k].hp * 100)];
  }
  depInfo(d, own3) {
    const o2 = { id: d.id, k: d.k, x: r32(d.x), y: r32(d.y), z: r32(d.z), yaw: r32(d.yaw), hp: Math.round(d.hp / DEPLOY[d.k].hp * 100), team: d.team, on: !!d.on, own: d.own, p: r2(d.p) };
    if (d.txt) o2.txt = d.txt;
    if (d.v) o2.v = d.v;
    if (d.pid) o2.pid = d.pid;
    if (d.pl) o2.pl = d.pl.map((p) => p ? { g: p.g, gr: r2(p.gr), w: r1(p.w), hp: r1(p.hp), f: p.f > 0 ? 1 : 0 } : null);
    if (d.k === "tank") o2.wtr = Math.round(d.wtr / 20) * 20;
    if (d.k === "battery") o2.chg = r1(d.chg);
    if (d.s && ["rig", "dryer", "packer", "still", "gen", "skord"].includes(d.k)) {
      const n3 = {};
      for (const s of d.s) if (s) n3[s.k] = (n3[s.k] ?? 0) + s.n;
      o2.n = n3;
      if (d.k === "still" || d.k === "gen") o2.job = Math.ceil(d.t);
    }
    if (own3 && LAGER.has(d.k)) {
      const n3 = {};
      for (const s of d.s) if (s && ITEMS[s.k]?.cat === "res") n3[s.k] = (n3[s.k] ?? 0) + s.n;
      o2.n = n3;
    }
    if (d.k === "saljlucka") {
      const v = hyllan(d);
      if (v) o2.v = v;
      if (own3) o2.ku = [d.ku?.n ?? 0, d.ku?.sum ?? 0, Math.round(this.w.kund.rykte * 100), d.ku?.st ?? 0];
    }
    if (d.k === "vapen") o2.sk = d.s.map((q) => q?.k ?? "");
    if (d.rr?.length) {
      o2.rr = d.rr;
      o2.rk = d.rk;
    }
    if (own3) {
      if (d.cn.length) o2.cn = d.cn;
      if (d.k === "rig") {
        o2.heat = Math.round(d.heat);
      }
      const q = d.net ? this.w.nets.get(d.net) : null;
      if (q) o2.net = [Math.round(q.sup), Math.round(q.dem)];
      if (d.lk) {
        o2.lk = d.lk;
        o2.dug = Math.floor(d.dug ?? 0);
      }
    }
    return o2;
  }
  contInfo(c) {
    return { id: c.id, k: c.k, x: r2(c.x), y: r2(c.y), z: r2(c.z), yaw: r2(c.yaw), lk: c.lk, full: nItems(c.s) > 0, ev: !!c.ev };
  }
  misc(k, id) {
    const w2 = this.w;
    switch (k) {
      case "d": {
        const d = w2.doors[id];
        return d ? [d.open ? 1 : 0, d.lock ? 1 : 0] : null;
      }
      case "g":
        return w2.panes[id] ? 1 : 0;
      case "t":
        return (w2.trees.get(id)?.left ?? 1) <= 0 ? 1 : 0;
      case "r":
        return (w2.rocks.get(id)?.left ?? 1) <= 0 ? 1 : 0;
      case "k":
        return (w2.scraps.get(id)?.left ?? 1) <= 0 ? 1 : 0;
      case "l":
        return w2.valt.has(id) ? 1 : 0;
      case "h": {
        const h = w2.heists[id];
        return h ? { st: h.st, amt: h.amt, ...w2.m.heists[id].k === "evidence" ? { n: w2.evStock } : {} } : null;
      }
      default:
        return void 0;
    }
  }
  /** Drönaren man flyger är ett extra par ögon. */
  oga(c) {
    return c.a.dr ? this.w.dron.get(c.a.dr) : void 0;
  }
  near(c, x, z) {
    const l = dist2(c.a.mv.x, c.a.mv.z, x, z), d = this.oga(c);
    return d ? Math.min(l, dist2(d.x, d.z, x, z)) : l;
  }
  /** Syns den andra spelaren? Skydd mot fusk som visar folk genom väggar. */
  visible(c, b) {
    const a = c.a, w2 = this.w;
    if (b.id === a.id || b.team === a.team) return true;
    const d = this.near(c, b.mv.x, b.mv.z);
    if (d > RA) return false;
    if (b.kind !== "pl") return true;
    if (a.st === DEAD || a.st === JAIL) return d < 60 && w2.sees(a, b);
    if (d < 11) return true;
    const t = c.seen.get(b.id) ?? -9;
    if (w2.t - t < 0.5) return true;
    let v = w2.sees(a, b, RA);
    const o2 = v ? void 0 : this.oga(c);
    if (o2) {
      const h = b.mv.y + (b.car ? 1.1 : 1.6 - 0.55 * b.mv.cr);
      v = (!w2.smokes.length || !w2.smokeBetween(o2.x, o2.y, o2.z, b.mv.x, h, b.mv.z)) && (w2.col.los(o2.x, o2.y - 0.1, o2.z, b.mv.x, h, b.mv.z, 2, b.car) || w2.col.los(o2.x, o2.y - 0.1, o2.z, b.mv.x, b.mv.y + 0.8, b.mv.z, 2, b.car));
    }
    if (!v && d < 90) {
      const e = w2.eye(a), cs = Math.cos(a.yaw), sn = Math.sin(a.yaw);
      for (const [sx, sy] of [[0.75, 0.35], [-0.75, 0.35], [0, 1]]) {
        const x = e.x + cs * sx + sn * 1.6, z = e.z - sn * sx + cs * 1.6, y = e.y + sy;
        if (w2.col.los(e.x, e.y, e.z, x, y, z, 2) && w2.col.los(x, y, z, b.mv.x, b.mv.y + 1.45, b.mv.z, 2, b.car)) {
          v = true;
          break;
        }
      }
    }
    if (!v && b.noise > d * 1.15 && d < 40) v = true;
    if (v) c.seen.set(b.id, w2.t);
    return v;
  }
  depVis(c, d) {
    const a = c.a;
    if (d.team === a.team) return true;
    const q = this.near(c, d.x, d.z);
    if (d.k === "stash") return q < 4;
    if (d.k === "tunnel" && !d.hitt) return q < 5;
    if (q < 7) return true;
    if (q > 60) return false;
    const e = this.w.eye(a), f = DEPLOY[d.k];
    const y = f.at === "ceil" ? d.y - 0.2 : f.at === "wall" ? d.y : d.y + f.h * 0.7;
    const X = d.x + Math.sin(d.yaw) * 0.2, Z = d.z + Math.cos(d.yaw) * 0.2, o2 = this.oga(c);
    return this.w.col.los(e.x, e.y, e.z, X, y, Z, 2, d.id) || !!o2 && this.w.col.los(o2.x, o2.y - 0.1, o2.z, X, y, Z, 2, d.id);
  }
  me(c) {
    const a = c.a, w2 = this.w, m = a.mv, q = w2.modOf(a);
    const o2 = { s: a.seq, m: [m.x, m.y, m.z, m.vx, m.vy, m.vz, m.gr ? 1 : 0, m.cr, m.st, m.sw ? 1 : 0, m.sp ? 1 : 0, m.mt, m.tx, m.ty, m.tz, m.jl ? 1 : 0, m.lad, m.tn].map((n3) => Math.round(n3 * 1e4) / 1e4), mod: [r32(q.speed), q.down ? 1 : 0, q.frozen ? 1 : 0, q.noSprint ? 1 : 0, q.sit ? 1 : 0], hp: r1(a.hp), arm: Math.round(a.arm), st: a.st, stT: r1(a.stT), stun: r1(a.stun), flash: r1(a.flash), act: a.act ? [a.act.k, a.act.label, r2(a.act.t), r2(a.act.dur)] : 0, rel: r2(a.rel), w: Math.floor(a.wanted), wt: Math.round(a.wantT), car: a.car, seat: a.seat, sel: a.sel, food: Math.round(a.food), prot: r1(a.protect), bl: 0 };
    const g = m.tn ? w2.col.gangar.find((e) => e.id === m.tn) : void 0;
    if (g) o2.tn = [g.id, g.ax, g.ay, g.az, g.bx, g.by, g.bz, r2(g.da), r2(g.db), gangLas(w2, a)];
    const q2 = this.oga(c);
    if (q2) o2.dr = { id: q2.id, m: [q2.x, q2.y, q2.z, q2.vx, q2.vy, q2.vz].map((n3) => Math.round(n3 * 1e4) / 1e4), bat: Math.ceil(q2.bat), sig: r2(q2.sig), hp: r2(q2.hp / DRON_HP), ev: q2.ev, ...q2.full && q2.ev >= 0 ? { full: 1 } : {}, f: q2.fynd };
    const v = a.car ? w2.cars.get(a.car) : null;
    if (v) o2.c = [v.x, v.y, v.z, v.yaw, v.vx, v.vy, v.vz, v.yr, v.steer, v.gr ? 1 : 0, v.pitch, v.roll].map((n3) => Math.round(n3 * 1e4) / 1e4);
    return o2;
  }
  bases(t) {
    const w2 = this.w, o2 = [];
    for (const b of w2.bases) {
      if (t === CRIME) o2.push({ id: b.id, x: r1(b.x), z: r1(b.z), r: r1(b.r), ev: Math.round(b.ev), state: b.state, t: Math.round(b.t), src: b.src, smell: r1(b.smell), pow: Math.round(b.pow), hot: Math.round(b.hot) });
      else if (b.ev >= 8 || b.state !== "none") {
        const k = b.state === "raid" || b.state === "ready" || b.state === "wait" ? 0 : 1 - b.ev / 60;
        o2.push({ id: b.id, x: Math.round(b.x + b.ox * k), z: Math.round(b.z + b.oz * k), r: Math.round(b.r + 6 + 34 * k), ev: Math.round(b.ev), state: b.state, t: Math.round(b.t), src: Object.fromEntries(Object.entries(b.src).map(([q, n3]) => [q, Math.round(n3)])) });
      }
    }
    return o2;
  }
  eco(a) {
    const w2 = this.w, cr = a.team === CRIME;
    return { rate: Math.round(w2.rate), hist: w2.rateH.slice(-40), coins: cr ? Math.round(w2.coins * 1e4) / 1e4 : 0, vil: w2.villages.map((v) => ({ rep: r1(v.rep), dem: Object.fromEntries(Object.entries(v.dem).map(([k, n3]) => [k, r2(n3)])), warn: Math.round(v.warn), order: cr && v.order ? { ...v.order, t: Math.round(v.order.t) } : null })), ext: w2.ext.map((e) => ({ st: cr || e.st === "called" || e.st === "here" ? e.st : "idle", t: Math.round(e.t), sum: cr ? Math.round(e.sum) : 0 })), bases: this.bases(a.team), budget: cr ? 0 : Math.round(w2.budget), calls: cr ? [] : w2.calls.map((q) => ({ id: q.id, k: q.k, x: r1(q.x), z: r1(q.z), txt: q.txt, t: Math.round(q.t) })), alarms: [...w2.alarms.values()].filter((q) => cr || q.told).map((q) => ({ shell: q.shell, t: Math.max(0, Math.round(q.t - w2.t)), ...q.told ? {} : { d: Math.max(1, Math.round(q.jam - w2.t)) }, ...q.tyst ? { q: 1 } : {} })), larm: larmInfo(w2, a), van: w2.van.st && w2.cars.has(w2.van.car) ? { car: w2.van.car, st: w2.van.st, t: Math.round(w2.van.t) } : null, jam: cr ? w2.jam.map((j) => ({ x: r1(j.x), z: r1(j.z), t: Math.round(j.t - w2.t) })) : [] };
  }
  snap(c, dirty, still) {
    const w2 = this.w, a = c.a, o2 = { t: "s", T: Math.round(w2.t * 1e4) / 1e4, me: this.me(c) };
    const n3 = c.n++, D7 = [];
    const every = (k) => c.full || (n3 + 1) % k === 0;
    const put = (k, v) => {
      const s = JSON.stringify(v);
      if (c.last[k] !== s) {
        c.last[k] = s;
        o2[k] = v;
      }
    };
    if (c.full) {
      w2.doors.forEach((d, i) => {
        if (d.open || d.lock) D7.push(["d", i, this.misc("d", i)]);
      });
      w2.panes.forEach((p, i) => {
        if (p) D7.push(["g", i, 1]);
      });
      for (const [k, m] of [["t", w2.trees], ["r", w2.rocks], ["k", w2.scraps]]) for (const [id, q] of m) if (q.left <= 0) D7.push([k, id, 1]);
      for (const i of w2.valt.keys()) D7.push(["l", i, 1]);
      w2.heists.forEach((_, i) => D7.push(["h", i, this.misc("h", i)]));
    }
    const A = [], xA = [];
    for (const b of w2.actors.values()) {
      if (b.gone || !this.visible(c, b)) {
        if (c.row.delete(b.id)) xA.push(b.id);
        continue;
      }
      const known = c.info.get(b.id);
      if (known === void 0 || dirty.has("A" + b.id)) {
        const inf = { id: b.id, kind: b.kind, team: b.team, name: b.name, look: b.look, bot: b.bot, slot: b.slot, key: b.kind === "pl" ? void 0 : b.key };
        const s2 = JSON.stringify(inf);
        if (s2 !== known) {
          c.info.set(b.id, s2);
          D7.push(["A", b.id, inf]);
        }
      }
      const row = this.aRow(b), s = row.join();
      if (c.row.get(b.id) !== s) {
        c.row.set(b.id, s);
        A.push(row);
      }
    }
    for (const id of c.info.keys()) if (!w2.actors.has(id)) {
      c.info.delete(id);
      if (c.row.delete(id)) xA.push(id);
      D7.push(["A", id, null]);
    }
    if (A.length) o2.A = A;
    if (xA.length) o2.xA = xA;
    const V = [], xV = [];
    for (const v of w2.cars.values()) {
      const d = this.near(c, v.x, v.z);
      if (d > (c.vrow.has(v.id) ? RV + 15 : RV)) {
        if (c.vrow.delete(v.id)) xV.push(v.id);
        continue;
      }
      const kn = c.vinfo.get(v.id);
      if (kn === void 0 || dirty.has("V" + v.id)) {
        const inf = { id: v.id, k: v.k, col: v.col, team: v.team, seats: v.seats, cont: v.cont, ...v.lock ? { lk: 1 } : {} };
        const s2 = JSON.stringify(inf);
        if (s2 !== kn) {
          c.vinfo.set(v.id, s2);
          D7.push(["V", v.id, inf]);
        }
      }
      const row = this.vRow(v), s = row.join();
      if (c.vrow.get(v.id) !== s) {
        c.vrow.set(v.id, s);
        V.push(row);
      }
    }
    for (const id of c.vinfo.keys()) if (!w2.cars.has(id)) {
      c.vinfo.delete(id);
      if (c.vrow.delete(id)) xV.push(id);
      D7.push(["V", id, null]);
    }
    if (V.length) o2.V = V;
    if (xV.length) o2.xV = xV;
    if (w2.thrown.length || c.last.O) put("O", w2.thrown.filter((q) => this.near(c, q.x, q.z) < 110).map((q) => [q.id, q.k, r2(q.x), r2(q.y), r2(q.z)]));
    if (w2.fires.length || w2.smokes.length || c.last.F) put("F", [...w2.fires.map((f) => [f.id, 0, r1(f.x), r1(f.y), r1(f.z), r1(f.r)]), ...w2.smokes.map((f) => [f.id, 1, r1(f.x), r1(f.y), r1(f.z), 3.4])]);
    if (w2.dron.size || c.last.N) {
      put("N", [...w2.dron.values()].filter((q) => q.team === a.team || this.near(c, q.x, q.z) < 150).map((q) => [q.id, r2(q.x), r2(q.y), r2(q.z), r2(q.yaw), r2(q.pitch), (q.lamp ? DF.lamp : 0) | (q.varm ? DF.varm : 0) | (q.st === 3 ? DF.mark : 0) | (q.st === 4 ? DF.faller : 0) | (q.st === 1 || q.st === 2 ? DF.hem : 0), q.team]));
      if (every(3)) {
        const q = this.oga(c);
        put("H", q ? hetaPunkter(w2, q) : []);
      }
    }
    const send = (k, id, v) => {
      const key = k + id, s = JSON.stringify(v);
      if (c.ent.get(key) !== s) {
        c.ent.set(key, s);
        D7.push([k, id, v]);
      }
    };
    const drop = (k, id) => {
      if (c.ent.delete(k + id)) D7.push([k, id, null]);
    };
    for (const key of dirty) {
      const k = key[0], id = +key.slice(1);
      if (k === "P") {
        const p = w2.pieces.get(id);
        if (!p) drop("P", id);
        else if (c.ent.has(key) || this.near(c, p.x, p.z) < RP) send("P", id, this.pInfo(id));
      } else if (k === "D") {
        const d = w2.deps.get(id);
        if (!d) drop("D", id);
        else if (c.ent.has(key) || this.near(c, d.x, d.z) < RD && this.depVis(c, d)) send("D", id, this.depInfo(d, d.team === a.team));
      } else if (k === "C") {
        const q = w2.conts.get(id);
        if (!q || q.k === "trunk") drop("C", id);
        else if (c.ent.has(key) || this.near(c, q.x, q.z) < 90) send("C", id, this.contInfo(q));
      } else if ("dgtrkhl".includes(k)) {
        const v = this.misc(k, id);
        if (v !== void 0) D7.push([k, id, v]);
      }
    }
    if (every(8)) {
      for (const p of w2.pieces.values()) {
        const q = this.near(c, p.x, p.z), h = c.ent.has("P" + p.id);
        if (!h && q < RP) send("P", p.id, this.pInfo(p.id));
        else if (h && q > RP + 20) drop("P", p.id);
      }
      for (const d of w2.deps.values()) {
        const q = this.near(c, d.x, d.z), h = c.ent.has("D" + d.id);
        if (!h && q < RD && this.depVis(c, d)) send("D", d.id, this.depInfo(d, d.team === a.team));
        else if (h && (q > RD + 20 || d.team !== a.team && (d.k === "stash" ? q > 6 : d.k === "tunnel" && !d.hitt && q > 7))) drop("D", d.id);
      }
      for (const q of w2.conts.values()) {
        if (q.k === "trunk") continue;
        const l = this.near(c, q.x, q.z), h = c.ent.has("C" + q.id);
        if (!h && l < 90) send("C", q.id, this.contInfo(q));
        else if (h && l > 110) drop("C", q.id);
      }
    }
    put("inv", a.inv.map(slotRow));
    if (every(3) || a.craft.length) put("craft", { q: a.craft.map((j) => [j.r, j.n, r1(j.t)]), wb: w2.benchLevel(a) });
    const S3 = store(w2, a);
    if (a.open && !S3) a.open = 0;
    put("cont", S3 ? { id: S3.id, k: S3.c?.k ?? "dep", n: S3.d ? DEPLOY[S3.d.k].n : S3.c?.k === "trunk" ? "Bagageutrymme" : S3.c?.k === "bag" ? S3.c.ev ? "Beslagsv\xE4ska" : "V\xE4ska" : S3.c?.k === "stash" ? "G\xF6mst\xE4llets l\xE5da" : LOOTN[S3.c?.lk ?? "crate"] ?? "L\xE5da", s: S3.s.map(slotRow), ok: S3.d ? S3.d.k : void 0 } : 0);
    if (every(2) || a.act) {
      const u = still ? null : findUse(w2, a);
      put("hint", u ? { k: u.k, id: u.id, label: u.label, dur: u.dur, x: r2(u.x), y: r2(u.y), z: r2(u.z), bad: u.bad, sub: u.sub } : 0);
    }
    if (every(6)) put("team", w2.players(a.team).map((b) => ({ id: b.id, name: b.name, hp: Math.round(b.hp), st: b.st, w: Math.floor(b.wanted), x: r1(b.mv.x), z: r1(b.mv.z), car: b.car, bot: b.bot })));
    if (every(8)) {
      const M = w2.match;
      put("W", { t: r2(w2.time), day: w2.day, hour: r2(w2.hour), rain: r2(w2.rain), wet: r2(w2.wet), cloud: r2(w2.cloud), pts: [Math.round(M.pts[1]), Math.round(M.pts[2])], over: M.over, days: M.days, target: M.target, mode: M.mode, left: Math.max(0, Math.round((M.days - w2.day + 1) * 720 - w2.time)), paused: this.paused });
    }
    if (every(15)) put("eco", this.eco(a));
    if (every(45)) put("score", w2.players().map((b) => ({ id: b.id, name: b.name, team: b.team, bot: b.bot, ...b.stats, ping: [...this.cl].find((q) => q.a === b)?.ping ?? 0 })));
    if (c.ev.length) {
      o2.e = c.ev;
      c.ev = [];
    }
    if (D7.length) o2.d = D7;
    c.full = false;
    c.conn.send(o2);
  }
  pInfo(id) {
    const p = this.w.pieces.get(id);
    return { id, k: p.k, x: r32(p.x), y: r32(p.y), z: r32(p.z), yaw: Math.round(p.yaw * 1e5) / 1e5, g: p.g, hp: Math.round(p.hp / pieceHp(p.k, p.g) * 100), st: r2(p.st), h: p.h === void 0 ? void 0 : r32(p.h), team: p.team };
  }
};
var LOOTN = { trash: "Sopcontainer", crate: "Tr\xE4l\xE5da", tool: "Verktygsl\xE5da", weapon: "Vapenl\xE5da", tech: "Tekniksk\xE5p" };

// src/shared/net/lobby.ts
var ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var num = (v, lo, hi, d) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;
function cleanOpt(o2, base) {
  const b = base ?? { mode: "match", days: 3, target: 150, size: 2, bots: true, skill: 1, pub: false };
  const q = o2 ?? {};
  return { mode: q.mode === "sandbox" || q.mode === "match" ? q.mode : b.mode, days: num(q.days, 1, 9, b.days), target: num(q.target, 50, 2e3, b.target), size: num(q.size, 1, 4, b.size), bots: typeof q.bots === "boolean" ? q.bots : b.bots, skill: num(q.skill, 0, 2, b.skill ?? 1), pub: typeof q.pub === "boolean" ? q.pub : b.pub };
}
var Lobby = class {
  constructor(code, opt, hub2, save) {
    this.code = code;
    this.opt = opt;
    this.hub = hub2;
    this.save = save;
    if (save) this.begin();
  }
  code;
  opt;
  hub;
  peers = /* @__PURE__ */ new Set();
  room = null;
  host = "";
  idle = 0;
  saveT = 0;
  save;
  count(t, but) {
    let n3 = 0;
    for (const p of this.peers) if (p !== but && p.team === t) n3++;
    return n3;
  }
  /** Skickar väntrummets läge till alla som inte är inne i spelet. */
  cast() {
    const l = [...this.peers];
    for (const p of l) if (!p.cl) p.conn.send({ t: "lobby", code: this.code, opt: this.opt, tok: p.tok, host: p.tok === this.host, players: l.map((q) => ({ id: q.id, name: q.name, team: q.team, ready: q.ready, me: q === p, host: q.tok === this.host, look: q.look })) });
  }
  begin() {
    this.room = new Room(this.code, { ...this.opt, seed: Math.floor(Math.random() * 1e6) }, this.save);
    this.save = void 0;
  }
  start() {
    if (this.room) return;
    this.begin();
    for (const p of this.peers) this.enter(p);
    this.hub.log(`Rum ${this.code}: matchen b\xF6rjar med ${this.peers.size} spelare`);
  }
  enter(p) {
    const h = { t: "hello", v: PROTO, name: p.name, look: p.look, team: p.team, tok: p.tok };
    const c = this.room.join(p.conn, h);
    if (typeof c === "string") {
      p.conn.send({ t: "err", txt: c });
      return;
    }
    p.cl = c;
    p.team = c.a.team;
  }
  add(p) {
    for (const q of [...this.peers]) if (q.tok === p.tok) {
      this.peers.delete(q);
      q.lob = null;
      q.dead = true;
      if (q.cl) q.cl = null;
      q.conn.close?.();
    }
    this.peers.add(p);
    p.lob = this;
    if (!this.host || ![...this.peers].some((q) => q.tok === this.host)) this.host = p.tok;
    this.idle = 0;
    if (this.room) this.enter(p);
    else {
      if (this.count(p.team, p) >= this.opt.size) p.team = p.team === 1 ? 2 : 1;
    }
    this.cast();
  }
  drop(p) {
    if (!this.peers.delete(p)) return;
    p.lob = null;
    if (p.cl && this.room) this.room.leave(p.cl);
    p.cl = null;
    if (this.host === p.tok) this.host = [...this.peers][0]?.tok ?? "";
    this.cast();
  }
  /** Tillbaka till väntrummet efter en färdig match. */
  again() {
    if (!this.room) return;
    this.room = null;
    for (const p of this.peers) {
      p.cl = null;
      p.ready = false;
    }
    this.cast();
  }
  tick(dt) {
    if (this.room) {
      this.room.tick();
      if (this.opt.mode === "sandbox" && (this.saveT += dt) > 60) {
        this.saveT = 0;
        this.keep();
      }
    }
    if (this.peers.size) {
      this.idle = 0;
      return true;
    }
    this.idle += dt;
    if (this.idle < (this.room ? 120 : 30)) return true;
    this.keep();
    return false;
  }
  keep() {
    if (this.room && this.opt.mode === "sandbox") this.hub.o.store?.(this.code, this.opt, saveWorld(this.room.w));
  }
};
var Hub = class {
  constructor(o2 = {}) {
    this.o = o2;
  }
  o;
  rooms = /* @__PURE__ */ new Map();
  ids = 1;
  seen = 0;
  log(s) {
    this.o.log?.(s);
  }
  connect(conn) {
    return { id: this.ids++, conn, tok: "", name: "Spelare", look: sanitizeLook(null), team: 1, ready: false, lob: null, cl: null, n: 0, dead: false };
  }
  code() {
    for (; ; ) {
      let s = "";
      for (let i = 0; i < 4; i++) s += ABC[Math.floor(Math.random() * ABC.length)];
      if (!this.rooms.has(s)) return s;
    }
  }
  hello(p, h) {
    if (h.v !== PROTO) {
      p.conn.send({ t: "err", txt: "Du har en annan version av spelet \xE4n servern. Ladda om sidan." });
      return;
    }
    p.tok = String(h.tok || "").slice(0, 40) || Math.random().toString(36).slice(2) + this.seen++;
    p.name = cleanText(String(h.name || ""), 16) || "Spelare";
    p.look = sanitizeLook(h.look);
    p.team = h.team === 2 ? 2 : h.team === 1 ? 1 : 1;
    const c = String(h.room ?? "").toUpperCase().replace(/[^A-Z0-9*]/g, "").slice(0, 8);
    let l;
    if (c === "*") {
      l = [...this.rooms.values()].find((r) => r.opt.pub && r.peers.size < r.opt.size * 2 && !r.room?.w.match.over);
      if (!l) l = this.make({ ...cleanOpt(h.opt), pub: true });
      if (l && !h.team) p.team = l.count(1) <= l.count(2) ? 1 : 2;
    } else if (c) {
      l = this.rooms.get(c);
      if (!l) {
        const s = this.o.load?.(c);
        if (s) {
          l = new Lobby(c, cleanOpt(s.opt), this, s.data);
          this.rooms.set(c, l);
        }
      }
      if (!l) {
        p.conn.send({ t: "err", txt: `Rummet ${c} finns inte. Kontrollera koden.` });
        return;
      }
      if (l.peers.size >= l.opt.size * 2 && ![...l.peers].some((q) => q.tok === p.tok)) {
        p.conn.send({ t: "err", txt: "Rummet \xE4r fullt." });
        return;
      }
    } else l = this.make(cleanOpt(h.opt));
    if (!l) {
      p.conn.send({ t: "err", txt: "Servern har inte plats f\xF6r fler rum just nu." });
      return;
    }
    l.add(p);
    this.log(`${p.name} gick in i rum ${l.code}`);
  }
  make(o2) {
    if (this.rooms.size >= (this.o.max ?? 24)) return null;
    const l = new Lobby(this.code(), o2, this);
    this.rooms.set(l.code, l);
    return l;
  }
  msg(p, m) {
    if (p.dead || !m || typeof m !== "object") return;
    if (++p.n > 160) return;
    if (m.t === "hello") {
      if (!p.lob) this.hello(p, m);
      return;
    }
    const l = p.lob;
    if (!l) return;
    if (l.room && p.cl) {
      if (m.t === "again") {
        if (l.room.w.match.over) l.again();
        return;
      }
      if (m.t === "team" || m.t === "ready" || m.t === "opt" || m.t === "start" || m.t === "pause" || m.t === "debug" || m.t === "save") return;
      l.room.msg(p.cl, m);
      return;
    }
    const host = p.tok === l.host;
    switch (m.t) {
      case "team": {
        const t = m.team === 2 ? 2 : 1;
        if (t !== p.team && l.count(t) < l.opt.size) {
          p.team = t;
          p.ready = false;
          l.cast();
        }
        break;
      }
      case "ready":
        p.ready = !!m.on;
        l.cast();
        break;
      case "opt":
        if (host) {
          l.opt = cleanOpt(m.opt, l.opt);
          l.cast();
        }
        break;
      case "start":
        if (host) l.start();
        break;
      case "look":
        p.look = sanitizeLook(m.look);
        l.cast();
        break;
      case "chat": {
        const txt = String(m.txt ?? "").replace(/[\u0000-\u001f<>]/g, "").slice(0, 140).trim();
        if (txt) for (const q of l.peers) q.conn.send({ t: "chat", from: p.name, team: p.team, txt, all: true });
        break;
      }
      case "ping":
        p.conn.send({ t: "pong", n: m.n });
        break;
      default:
        break;
    }
  }
  close(p) {
    p.dead = true;
    p.lob?.drop(p);
  }
  secT = 0;
  /** Kör alla rum ett steg. Ska anropas 30 gånger i sekunden. */
  tick() {
    const dt = 1 / 30;
    if ((this.secT += dt) >= 1) {
      this.secT = 0;
      for (const l of this.rooms.values()) for (const p of l.peers) p.n = 0;
    }
    for (const [c, l] of this.rooms) {
      let ok = true;
      try {
        ok = l.tick(dt);
      } catch (e) {
        this.log(`Fel i rum ${c}: ${String(e?.stack ?? e)}`);
      }
      if (!ok) {
        this.rooms.delete(c);
        this.log(`Rum ${c} st\xE4ngdes`);
      }
    }
  }
  list() {
    return [...this.rooms.values()].filter((l) => l.opt.pub).map((l) => ({ code: l.code, n: l.peers.size, of: l.opt.size * 2, on: !!l.room, mode: l.opt.mode, host: [...l.peers].find((p) => p.tok === l.host)?.name ?? "" }));
  }
  saveAll() {
    for (const l of this.rooms.values()) l.keep();
  }
};

// src/server/main.ts
var here = dirname(fileURLToPath(import.meta.url));
var saves = join(here, "..", "saves");
var arg = (n3) => {
  const i = process.argv.indexOf("--" + n3);
  return i > 0 ? process.argv[i + 1] : void 0;
};
var PORT = Number(arg("port") ?? process.env.PORT ?? 8080);
var HOST = arg("host") ?? process.env.HOST ?? "0.0.0.0";
var time = () => (/* @__PURE__ */ new Date()).toTimeString().slice(0, 8);
var log = (s) => console.log(`${time()}  ${s}`);
var hub = new Hub({ max: Number(process.env.MAX_ROOMS ?? 24), log, load: (c) => {
  try {
    const f = join(saves, `${c}.json`);
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
  } catch (e) {
    log(`Kunde inte l\xE4sa rum ${c}: ${String(e)}`);
    return null;
  }
}, store: (c, opt, data) => {
  try {
    mkdirSync(saves, { recursive: true });
    const f = join(saves, `${c}.json`);
    writeFileSync(f + ".tmp", JSON.stringify({ opt, data }));
    renameSync(f + ".tmp", f);
  } catch (e) {
    log(`Kunde inte spara rum ${c}: ${String(e)}`);
  }
} });
var TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml" };
var cache2 = /* @__PURE__ */ new Map();
var OPEN = /* @__PURE__ */ new Set(["/index.html", "/game.js", "/razzia.html"]);
var PAGE = existsSync(join(here, "index.html")) ? join(here, "index.html") : join(here, "..", "RAZZIA.html");
var http = createServer((q, r) => {
  const p = normalize(decodeURIComponent((q.url ?? "/").split("?")[0])).replace(/\\/g, "/");
  if (p === "/rooms") {
    r.writeHead(200, { "content-type": TYPE[".json"], "cache-control": "no-store", "access-control-allow-origin": "*" });
    r.end(JSON.stringify(hub.list()));
    return;
  }
  const f = p === "/" ? "/index.html" : p, file = f === "/index.html" ? PAGE : join(here, f);
  if (q.method !== "GET" && q.method !== "HEAD" || !OPEN.has(f) || !existsSync(file)) {
    r.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    r.end("Finns inte");
    return;
  }
  const t = statSync(file).mtimeMs;
  let c = cache2.get(file);
  if (!c || c.t !== t) {
    const raw = readFileSync(file);
    c = { t, raw, gz: gzipSync(raw) };
    cache2.set(file, c);
  }
  const tag = `"${Math.round(t)}"`;
  if (q.headers["if-none-match"] === tag) {
    r.writeHead(304);
    r.end();
    return;
  }
  const gz = /\bgzip\b/.test(String(q.headers["accept-encoding"] ?? ""));
  r.writeHead(200, { "content-type": TYPE[extname(file)] ?? "application/octet-stream", etag: tag, "cache-control": "no-cache", ...gz ? { "content-encoding": "gzip" } : {} });
  r.end(q.method === "HEAD" ? void 0 : gz ? c.gz : c.raw);
});
var wss = new import_websocket_server.default({ server: http, path: "/ws", maxPayload: 64 * 1024, perMessageDeflate: { threshold: 600, zlibDeflateOptions: { level: 3 } } });
var alive = /* @__PURE__ */ new WeakMap();
wss.on("connection", (s) => {
  alive.set(s, true);
  s._socket?.setNoDelay(true);
  const p = hub.connect({ send: (m) => {
    if (s.readyState === 1 && s.bufferedAmount < 2e6) s.send(JSON.stringify(m));
  }, close: () => s.close() });
  s.on("message", (d) => {
    let m;
    try {
      m = JSON.parse(String(d));
    } catch {
      return;
    }
    try {
      hub.msg(p, m);
    } catch (e) {
      log(`Fel fr\xE5n ${p.name}: ${String(e?.stack ?? e)}`);
    }
  });
  s.on("pong", () => alive.set(s, true));
  s.on("close", () => hub.close(p));
  s.on("error", () => s.terminate());
});
setInterval(() => {
  for (const s of wss.clients) {
    if (!alive.get(s)) {
      s.terminate();
      continue;
    }
    alive.set(s, false);
    s.ping();
  }
}, 1e4);
var last2 = performance.now();
var acc = 0;
setInterval(() => {
  const n3 = performance.now();
  acc += Math.min(250, n3 - last2);
  last2 = n3;
  while (acc >= 1e3 / 30) {
    acc -= 1e3 / 30;
    hub.tick();
  }
}, 5);
var fail = (e) => {
  if (e.code === "EADDRINUSE") console.error(`
Port ${PORT} anv\xE4nds redan. St\xE4ng det andra programmet eller v\xE4lj en annan port:
  npm start -- --port ${PORT + 1}
`);
  else console.error(e);
  process.exit(1);
};
http.on("error", fail);
wss.on("error", fail);
http.listen(PORT, HOST, () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address), url = `http://localhost:${PORT}`;
  console.log(`
  RAZZIA \xE4r ig\xE5ng

  P\xE5 den h\xE4r datorn:      ${url}${ips.map((i) => `
  Andra i samma n\xE4tverk:  http://${i}:${PORT}`).join("")}

  St\xE4ng servern med Ctrl+C.
`);
  if (process.argv.includes("--open")) {
    try {
      const c = process.platform === "win32" ? spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }) : spawn(process.platform === "darwin" ? "open" : "xdg-open", [url], { detached: true, stdio: "ignore" });
      c.on("error", () => {
      });
      c.unref();
    } catch {
    }
  }
});
var bye = () => {
  hub.saveAll();
  process.exit(0);
};
process.on("SIGINT", bye);
process.on("SIGTERM", bye);
