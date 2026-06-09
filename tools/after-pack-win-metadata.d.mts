type WindowsMetadataAppInfo = {
  buildVersion: string;
  companyName?: string | null;
  copyright: string;
  getVersionInWeirdWindowsForm: () => string;
  productFilename: string;
  productName: string;
  shortVersion?: string | null;
  shortVersionWindows?: string | null;
};

type WindowsMetadataPlatformOptions = {
  legalTrademarks?: string | null;
  requestedExecutionLevel?: string | null;
};

type RceditBundle = {
  x64: string;
  x86: string;
};

type AfterPackContext = {
  appOutDir: string;
  electronPlatformName: string;
  packager: {
    appInfo: WindowsMetadataAppInfo;
    config: {
      toolsets?: {
        winCodeSign?: unknown;
      };
    };
    getIconPath: () => Promise<string | null>;
    platformSpecificBuildOptions?: WindowsMetadataPlatformOptions | null;
  };
};

export function buildWindowsMetadataRceditArgs(options: {
  appOutDir: string;
  appInfo: WindowsMetadataAppInfo;
  iconPath?: string | null;
  platformOptions?: WindowsMetadataPlatformOptions | null;
}): string[];

export function getRceditPathForArch(bundle: RceditBundle, arch?: string): string;

export function assertWindowsMetadataFilesExist(options: {
  executablePath: string;
  iconPath?: string | null;
  rceditPath: string;
}): void;

export function isCliEntrypoint(importMetaUrl: string, argvPath?: string): boolean;

export default function afterPack(context: AfterPackContext): Promise<void>;
