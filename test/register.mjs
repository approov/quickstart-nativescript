// Lets Node load the TypeScript files in <demo>/shapes, which import each
// other without a file extension as webpack allows. Node strips the types.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
      try {
        return nextResolve(specifier + '.ts', context);
      } catch (e) {
        // not a TypeScript file: resolve it as it is
      }
    }
    return nextResolve(specifier, context);
  },
});
